import { useEffect, useState, type FormEvent } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api';
import { fileProblem, formatBytes } from '../format';
import { useLibrary } from '../library';
import { Dialog } from './Dialog';

export function UploadDialog() {
  const { upload, closeUpload, refresh } = useLibrary();
  const navigate = useNavigate();
  const openDoc = useMatch('/d/:id');
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'create' | 'import'>(upload?.mode ?? 'create');
  const [hot, setHot] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!upload) return;
    setMode(upload.mode);
    setFile(null);
    setError(null);
    setHot(false);
    setBusy(false);
  }, [upload]);

  if (!upload) return null;
  const intent = upload;

  const importId = intent.documentId ?? openDoc?.params.id;
  const importTitle = intent.documentTitle;
  const canImport = Boolean(importId);

  function choose(next: File | null) {
    setError(null);
    if (!next) {
      setFile(null);
      return;
    }
    const problem = fileProblem(next);
    if (problem) {
      setFile(null);
      setError(problem);
      return;
    }
    setFile(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Choose a file to upload.');
      return;
    }
    const problem = fileProblem(file);
    if (problem) {
      setError(problem);
      return;
    }
    if (mode === 'import' && !importId) {
      setError('Open a document before importing into it.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await api.upload(file, mode, mode === 'import' ? importId : undefined);
      await refresh();
      if (mode === 'create') {
        closeUpload();
        navigate(`/d/${result.document.id}`);
      } else {
        intent.onImported?.(result.document);
        closeUpload();
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not import that file.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title="Upload a file"
      subtitle="Supported files: .txt, .md, and .docx, up to 5 MB. Markdown and Word files are converted into editable text."
      onClose={closeUpload}
    >
      <form className="dialog-body" onSubmit={(event) => void submit(event)}>
        <label
          className={hot ? 'dropzone hot' : 'dropzone'}
          onDragOver={(event) => {
            event.preventDefault();
            setHot(true);
          }}
          onDragLeave={() => setHot(false)}
          onDrop={(event) => {
            event.preventDefault();
            setHot(false);
            choose(event.dataTransfer.files[0] ?? null);
          }}
        >
          <input
            type="file"
            accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => choose(event.target.files?.[0] ?? null)}
          />
          <strong>Drop a file here, or browse</strong>
          <span>.txt, .md, or .docx · 5 MB maximum</span>
        </label>
        {file ? (
          <p className="file-chip">
            {file.name} · {formatBytes(file.size)}
          </p>
        ) : null}
        <fieldset className="mode-fieldset">
          <legend>What should happen to this file?</legend>
          <label className="radio-row">
            <input type="radio" name="upload-mode" checked={mode === 'create'} onChange={() => setMode('create')} />
            <span>
              <strong>Create a new document</strong>
              <small>The file name becomes the title.</small>
            </span>
          </label>
          <label className={canImport ? 'radio-row' : 'radio-row disabled'}>
            <input
              type="radio"
              name="upload-mode"
              checked={mode === 'import'}
              disabled={!canImport}
              onChange={() => setMode('import')}
            />
            <span>
              <strong>Import into the open document</strong>
              <small>
                {canImport
                  ? `Replaces the text in ${importTitle ? `“${importTitle}”` : 'the current document'}. The title stays the same.`
                  : 'Open a document first. Viewers cannot import.'}
              </small>
            </span>
          </label>
        </fieldset>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={closeUpload} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy || !file}>
            {busy ? 'Uploading…' : mode === 'import' ? 'Import into document' : 'Create document'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
