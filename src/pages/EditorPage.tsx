import { useEffect, useMemo, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { EditorContent, useEditor } from '@tiptap/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useAuth } from '../auth';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DownloadIcon, MoreIcon, ShareIcon } from '../components/Icons';
import { Menu, MenuItem } from '../components/Menu';
import { RenameDialog } from '../components/RenameDialog';
import { ShareDialog } from '../components/ShareDialog';
import { editorExtensions } from '../editor/extensions';
import { exportHtml, exportMarkdown } from '../editor/exportDoc';
import { FormatToolbar } from '../editor/FormatToolbar';
import { roleLabel } from '../format';
import { useLibrary } from '../library';
import type { DocumentDetail, SaveStatus } from '../types';

export function EditorPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const { refresh } = useLibrary();
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'ready'; doc: DocumentDetail } | { kind: 'error'; error: ApiError }>(
    { kind: 'loading' },
  );
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    api
      .getDocument(id)
      .then((result) => {
        if (!cancelled) setState({ kind: 'ready', doc: result.document });
      })
      .catch((cause) => {
        if (!cancelled) {
          setState({
            kind: 'error',
            error: cause instanceof ApiError ? cause : new ApiError(0, 'Could not open this document.', 'NETWORK'),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, user?.id]);

  if (state.kind === 'loading') {
    return (
      <div className="canvas">
        <article className="page skeleton-page" aria-hidden="true" />
      </div>
    );
  }

  if (state.kind === 'error') {
    const denied = state.error.code === 'FORBIDDEN';
    return (
      <div className="forbidden">
        <h1>{denied ? 'You don’t have access' : 'Document unavailable'}</h1>
        <p>{state.error.message}</p>
        <Link to="/" className="btn btn-primary">
          Back to documents
        </Link>
      </div>
    );
  }

  return (
    <EditorWorkspace
      key={`${state.doc.id}:${revision}`}
      doc={state.doc}
      onImported={(document) => {
        setState({ kind: 'ready', doc: document });
        setRevision((value) => value + 1);
        void refresh();
      }}
    />
  );
}

function EditorWorkspace({ doc, onImported }: { doc: DocumentDetail; onImported: (document: DocumentDetail) => void }) {
  const navigate = useNavigate();
  const { refresh, openUpload } = useLibrary();
  const canEdit = doc.role !== 'viewer';
  const canManage = doc.role === 'owner';
  const [title, setTitle] = useState(doc.title);
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const titleRef = useRef(doc.title);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const queuedRef = useRef(false);
  const canEditRef = useRef(canEdit);
  const canManageRef = useRef(canManage);
  const docIdRef = useRef(doc.id);
  const editorRef = useRef<Editor | null>(null);
  const bornRef = useRef(0);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const markDirtyRef = useRef<() => void>(() => undefined);
  const persistRef = useRef<() => Promise<void>>(async () => undefined);

  canEditRef.current = canEdit;
  canManageRef.current = canManage;
  docIdRef.current = doc.id;
  titleRef.current = title;

  const editor = useEditor({
    extensions: editorExtensions(),
    content: doc.contentHtml || '<p></p>',
    editable: canEdit,
    editorProps: {
      attributes: {
        'aria-label': 'Document body',
        spellcheck: 'true',
      },
    },
    onCreate: ({ editor: instance }) => {
      editorRef.current = instance;
      bornRef.current = Date.now();
    },
    onUpdate: ({ editor: instance }) => {
      editorRef.current = instance;
      setTick((value) => value + 1);
      if (Date.now() - bornRef.current < 120) return;
      markDirtyRef.current();
    },
    onSelectionUpdate: () => setTick((value) => value + 1),
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    document.title = `${title || 'Untitled'} — Ajaia Docs`;
    return () => {
      document.title = 'Ajaia Docs';
    };
  }, [title]);

  useEffect(() => {
    if (canManage && doc.title === 'Untitled document') {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [canManage, doc.title]);

  function markDirty() {
    if (!canEditRef.current) return;
    dirtyRef.current = true;
    if (canManageRef.current && !titleRef.current.replace(/[\u0000-\u001F\u007F]/g, '').trim()) {
      setStatus('error');
      setSaveError('Title cannot be empty.');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }
    setStatus('unsaved');
    setSaveError(null);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      void persistRef.current();
    }, 800);
  }

  async function persist() {
    const instance = editorRef.current;
    if (!instance || !canEditRef.current || savingRef.current) {
      if (savingRef.current) queuedRef.current = true;
      return;
    }
    const nextTitle = titleRef.current.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (canManageRef.current && !nextTitle) {
      setStatus('error');
      setSaveError('Title cannot be empty.');
      return;
    }
    savingRef.current = true;
    queuedRef.current = false;
    const html = instance.getHTML();
    const json = instance.getJSON();
    const payload = canManageRef.current
      ? { title: nextTitle, contentHtml: html, contentJson: json }
      : { contentHtml: html, contentJson: json };
    setStatus('saving');
    setSaveError(null);
    try {
      await api.updateDocument(docIdRef.current, payload);
      const unchanged = editorRef.current?.getHTML() === html && titleRef.current.replace(/[\u0000-\u001F\u007F]/g, '').trim() === nextTitle;
      if (unchanged) {
        dirtyRef.current = false;
        setStatus('saved');
      } else {
        dirtyRef.current = true;
        setStatus('unsaved');
        queuedRef.current = true;
      }
      void refresh().catch(() => undefined);
    } catch (cause) {
      setStatus('error');
      setSaveError(cause instanceof ApiError ? cause.message : 'Could not save this document.');
    } finally {
      savingRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        void persistRef.current();
      }
    }
  }

  markDirtyRef.current = markDirty;
  persistRef.current = persist;

  function saveNow() {
    if (!dirtyRef.current) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    void persistRef.current();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!dirtyRef.current) dirtyRef.current = canEditRef.current;
        if (timerRef.current) window.clearTimeout(timerRef.current);
        void persistRef.current();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (!dirtyRef.current || !canEditRef.current) return;
      const instance = editorRef.current;
      if (!instance) return;
      const nextTitle = titleRef.current.replace(/[\u0000-\u001F\u007F]/g, '').trim();
      if (canManageRef.current && !nextTitle) return;
      const payload = canManageRef.current
        ? { title: nextTitle, contentHtml: instance.getHTML(), contentJson: instance.getJSON() }
        : { contentHtml: instance.getHTML(), contentJson: instance.getJSON() };
      void api.updateDocument(docIdRef.current, payload);
    };
  }, []);

  const counts = useMemo(() => (editor ? readCounts(editor) : { words: doc.wordCount, characters: 0 }), [editor, doc.wordCount, tick]);

  async function remove() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteDocument(doc.id);
      dirtyRef.current = false;
      await refresh();
      navigate('/', { state: { notice: `“${titleRef.current}” was deleted.` } });
    } catch (cause) {
      setDeleteError(cause instanceof ApiError ? cause.message : 'Could not delete this document.');
    } finally {
      setDeleting(false);
    }
  }

  const statusLabel = {
    saved: 'All changes saved',
    saving: 'Saving…',
    unsaved: 'Unsaved changes',
    error: 'Save failed',
  }[status];

  return (
    <div className="editor-screen">
      <div className="sticky-stack">
        <header className="doc-header">
          <div className="title-wrap">
            {canManage ? (
              <input
                ref={titleInputRef}
                className="title-input"
                aria-label="Document title"
                data-testid="doc-title"
                value={title}
                maxLength={120}
                onChange={(event) => {
                  const next = event.target.value;
                  setTitle(next);
                  titleRef.current = next;
                  markDirty();
                }}
                onBlur={saveNow}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    event.currentTarget.blur();
                  }
                }}
              />
            ) : (
              <h1 className="title-static" data-testid="doc-title">
                {title}
              </h1>
            )}
            <span className={`badge badge-${doc.role}`}>{roleLabel(doc.role)}</span>
            {doc.role !== 'owner' ? <span className="owner-line">Owned by {doc.owner.name}</span> : null}
          </div>
          <div className="header-actions">
            {canEdit ? (
              <span className={`save-status save-${status}`} data-testid="save-status" role="status" aria-live="polite">
                <span className="save-dot" aria-hidden="true" />
                {statusLabel}
              </span>
            ) : null}
            {canEdit ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  dirtyRef.current = true;
                  if (timerRef.current) window.clearTimeout(timerRef.current);
                  void persist();
                }}
                disabled={status === 'saving' || status === 'saved'}
              >
                {status === 'saving' ? 'Saving…' : status === 'error' ? 'Retry' : 'Save'}
              </button>
            ) : null}
            <Menu label="Export" icon={<DownloadIcon />}>
              <MenuItem onClick={() => exportMarkdown(title || 'Untitled document', editor?.getHTML() ?? doc.contentHtml)}>
                Markdown
              </MenuItem>
              <MenuItem onClick={() => exportHtml(title || 'Untitled document', editor?.getHTML() ?? doc.contentHtml)}>
                HTML
              </MenuItem>
            </Menu>
            {canManage ? (
              <button type="button" className="btn btn-secondary" data-testid="share-button" onClick={() => setShareOpen(true)}>
                <ShareIcon />
                Share
              </button>
            ) : null}
            {canEdit ? (
              <Menu label="Document actions" icon={<MoreIcon />} iconOnly>
                {canManage ? <MenuItem onClick={() => setRenameOpen(true)}>Rename</MenuItem> : null}
                <MenuItem
                  onClick={() =>
                    openUpload({
                      mode: 'import',
                      documentId: doc.id,
                      documentTitle: titleRef.current,
                      onImported,
                    })
                  }
                >
                  Import file…
                </MenuItem>
                {canManage ? (
                  <MenuItem danger onClick={() => setConfirmDelete(true)}>
                    Delete
                  </MenuItem>
                ) : null}
              </Menu>
            ) : null}
          </div>
        </header>
        {!canEdit ? (
          <div className="view-banner" data-testid="view-banner" role="status">
            View only. {doc.owner.name} owns this document, and the editor is locked.
          </div>
        ) : null}
        {saveError ? (
          <div className="save-error-bar" role="alert">
            {saveError}
          </div>
        ) : null}
        <FormatToolbar editor={editor} disabled={!canEdit} words={counts.words} characters={counts.characters} />
      </div>
      <div className="canvas">
        <article className="page">
          <EditorContent editor={editor} />
        </article>
      </div>
      {shareOpen ? <ShareDialog documentId={doc.id} documentTitle={title} onClose={() => setShareOpen(false)} /> : null}
      {renameOpen ? (
        <RenameDialog
          title={title}
          onClose={() => setRenameOpen(false)}
          onRename={(next) => {
            setTitle(next);
            titleRef.current = next;
            setRenameOpen(false);
            dirtyRef.current = true;
            if (timerRef.current) window.clearTimeout(timerRef.current);
            void persist();
          }}
        />
      ) : null}
      {confirmDelete ? (
        <ConfirmDialog
          title="Delete this document?"
          body={`“${title}” will be removed for you and for anyone it was shared with.`}
          confirmLabel="Delete"
          busy={deleting}
          error={deleteError}
          onClose={() => {
            if (!deleting) setConfirmDelete(false);
          }}
          onConfirm={() => void remove()}
        />
      ) : null}
    </div>
  );
}

function readCounts(editor: Editor): { words: number; characters: number } {
  const storage = editor.storage.characterCount as
    | { words?: () => number; characters?: () => number }
    | undefined;
  if (storage?.words && storage.characters) {
    return { words: storage.words(), characters: storage.characters() };
  }
  const text = editor.getText().trim();
  if (!text) return { words: 0, characters: 0 };
  return { words: text.split(/\s+/).length, characters: editor.getText().length };
}
