import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
import { PlusIcon } from '../components/Icons';
import { firstName, formatEdited, greeting, matchesDocument, roleLabel } from '../format';
import { useLibrary } from '../library';
import type { DocumentSummary } from '../types';

export function HomePage() {
  const { user } = useAuth();
  const { documents, loading, query, creating, createDocument, openUpload } = useLibrary();
  const location = useLocation();
  const initialNotice = (location.state as { notice?: string } | null)?.notice ?? null;
  const [notice, setNotice] = useState(initialNotice);

  const visible = documents.filter((doc) => matchesDocument(doc, query));
  const owned = visible.filter((doc) => doc.role === 'owner');
  const shared = visible.filter((doc) => doc.role !== 'owner');

  return (
    <div className="home">
      <header className="home-head">
        <div>
          <p className="eyebrow">Library</p>
          <h1>
            {greeting()}, {user ? firstName(user.name) : 'there'}
          </h1>
          <p className="lede">
            Documents you own stay separate from anything shared with you. Each shared document shows the owner and whether
            you can edit or only read.
          </p>
        </div>
        <div className="home-actions">
          <button type="button" className="btn btn-primary" onClick={() => void createDocument()} disabled={creating}>
            <PlusIcon />
            {creating ? 'Creating…' : 'New document'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => openUpload({ mode: 'create' })}>
            Upload file
          </button>
        </div>
      </header>
      {notice ? (
        <div className="banner" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-ghost" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      ) : null}
      {loading ? (
        <div className="card-grid" aria-hidden="true">
          <div className="doc-card skeleton" />
          <div className="doc-card skeleton" />
          <div className="doc-card skeleton" />
        </div>
      ) : (
        <>
          <section className="home-section" aria-labelledby="owned-heading">
            <div className="section-head">
              <h2 id="owned-heading">Owned by me</h2>
              <span>{owned.length}</span>
            </div>
            <div className="card-grid">
              <button type="button" className="doc-card doc-card-new" onClick={() => void createDocument()} disabled={creating}>
                <span className="plus-tile">
                  <PlusIcon />
                </span>
                <span>New document</span>
              </button>
              {owned.map((doc) => (
                <DocCard key={doc.id} doc={doc} />
              ))}
            </div>
          </section>
          <section className="home-section" aria-labelledby="shared-heading">
            <div className="section-head">
              <h2 id="shared-heading">Shared with me</h2>
              <span>{shared.length}</span>
            </div>
            {shared.length === 0 ? (
              <p className="empty-copy">Nothing has been shared with you yet.</p>
            ) : (
              <div className="card-grid">
                {shared.map((doc) => (
                  <DocCard key={doc.id} doc={doc} shared />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function DocCard({ doc, shared = false }: { doc: DocumentSummary; shared?: boolean }) {
  return (
    <Link to={`/d/${doc.id}`} className="doc-card">
      <span className="card-kicker">{shared ? doc.owner.name : 'Owned by you'}</span>
      <span className="card-title">{doc.title}</span>
      <span className="card-preview">{doc.preview || 'Empty document'}</span>
      <span className="card-meta">
        <span>{formatEdited(doc.updatedAt)}</span>
        <span className={`badge badge-${doc.role}`}>{roleLabel(doc.role)}</span>
      </span>
    </Link>
  );
}
