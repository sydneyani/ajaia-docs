import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ApiError } from '../api';
import { useAuth } from '../auth';
import { formatEdited, matchesDocument, roleLabel } from '../format';
import { useLibrary } from '../library';
import { CheckIcon, DocIcon, Mark, MenuIcon, PlusIcon, SearchIcon, UploadIcon } from './Icons';

type SidebarProps = {
  open: boolean;
  onNavigate: () => void;
};

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const { user, accounts, login, logout } = useAuth();
  const { documents, query, setQuery, error, creating, createDocument, openUpload } = useLibrary();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!switcherOpen) return;
    function onPointer(event: MouseEvent) {
      if (!switcherRef.current?.contains(event.target as Node)) setSwitcherOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [switcherOpen]);

  const visible = documents.filter((doc) => matchesDocument(doc, query));
  const owned = visible.filter((doc) => doc.role === 'owner');
  const shared = visible.filter((doc) => doc.role !== 'owner');

  async function switchTo(email: string) {
    if (!user || email === user.email) {
      setSwitcherOpen(false);
      return;
    }
    setSwitching(email);
    setSwitchError(null);
    try {
      await login(email);
      setSwitcherOpen(false);
      onNavigate();
    } catch (cause) {
      setSwitchError(cause instanceof ApiError ? cause.message : 'Could not switch accounts.');
    } finally {
      setSwitching(null);
    }
  }

  return (
    <aside className={open ? 'sidebar open' : 'sidebar'} aria-label="Documents">
      <div className="sidebar-top">
        <NavLink to="/" className="brand" onClick={onNavigate}>
          <Mark />
          <span className="brand-name">
            Ajaia <span>Docs</span>
          </span>
        </NavLink>
        <div className="side-actions">
          <button type="button" className="btn btn-primary" onClick={() => void createDocument()} disabled={creating}>
            <PlusIcon />
            {creating ? 'Creating…' : 'New document'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              openUpload({ mode: 'create' });
              onNavigate();
            }}
          >
            <UploadIcon />
            Upload file
          </button>
        </div>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <label className="search">
          <SearchIcon />
          <input
            type="search"
            placeholder="Search documents"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search documents"
          />
        </label>
      </div>
      <div className="sidebar-scroll">
        <DocGroup label="Owned by me" docs={owned} empty="Documents you create show up here." onNavigate={onNavigate} />
        <DocGroup
          label="Shared with me"
          docs={shared}
          empty="When someone shares a document with you, it will show up here."
          onNavigate={onNavigate}
          showRole
        />
      </div>
      <div className="sidebar-foot" ref={switcherRef}>
        {switcherOpen ? (
          <div className="switcher" role="menu" aria-label="Switch account">
            {accounts.map((account) => (
              <button
                type="button"
                role="menuitem"
                key={account.id}
                className="switcher-item"
                onClick={() => void switchTo(account.email)}
                disabled={switching !== null}
              >
                <span className="avatar" style={{ background: account.color }}>
                  {account.initials}
                </span>
                <span className="user-meta">
                  <strong>{account.name}</strong>
                  <span>{account.email}</span>
                </span>
                {user?.id === account.id ? <CheckIcon /> : null}
              </button>
            ))}
            <button
              type="button"
              className="switcher-item sign-out"
              onClick={() => {
                void logout();
                setSwitcherOpen(false);
              }}
            >
              Sign out
            </button>
            {switchError ? <p className="form-error">{switchError}</p> : null}
          </div>
        ) : null}
        {user ? (
          <button type="button" className="user-button" onClick={() => setSwitcherOpen((value) => !value)}>
            <span className="avatar" style={{ background: user.color }}>
              {user.initials}
            </span>
            <span className="user-meta">
              <strong>{user.name}</strong>
              <span>Switch account</span>
            </span>
            <MenuIcon />
          </button>
        ) : null}
      </div>
    </aside>
  );
}

function DocGroup({
  label,
  docs,
  empty,
  onNavigate,
  showRole = false,
}: {
  label: string;
  docs: Array<{
    id: string;
    title: string;
    updatedAt: string;
    role: 'owner' | 'editor' | 'viewer';
    owner: { name: string };
  }>;
  empty: string;
  onNavigate: () => void;
  showRole?: boolean;
}) {
  return (
    <section className="doc-group" aria-label={label}>
      <h2 className="side-label">
        {label}
        <span>{docs.length}</span>
      </h2>
      {docs.length === 0 ? <p className="side-empty">{empty}</p> : null}
      {docs.map((doc) => (
        <NavLink
          key={doc.id}
          to={`/d/${doc.id}`}
          className={({ isActive }) => (isActive ? 'doc-link active' : 'doc-link')}
          onClick={onNavigate}
        >
          <DocIcon />
          <span>
            <span className="doc-link-title">{doc.title}</span>
            <span className="doc-link-meta">
              {showRole ? `${doc.owner.name} · ${roleLabel(doc.role)}` : formatEdited(doc.updatedAt)}
            </span>
          </span>
        </NavLink>
      ))}
    </section>
  );
}
