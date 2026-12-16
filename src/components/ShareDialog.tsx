import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api';
import { useAuth } from '../auth';
import { roleLabel } from '../format';
import type { ShareList } from '../types';
import { Dialog } from './Dialog';

type ShareDialogProps = {
  documentId: string;
  documentTitle: string;
  onClose: () => void;
};

export function ShareDialog({ documentId, documentTitle, onClose }: ShareDialogProps) {
  const { accounts } = useAuth();
  const [data, setData] = useState<ShareList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');
  const [busy, setBusy] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .shares(documentId)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((cause) => {
        if (!cancelled) setError(cause instanceof ApiError ? cause.message : 'Could not load sharing.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const candidates = useMemo(() => {
    if (!data) return accounts;
    const taken = new Set([data.owner.id, ...data.shares.map((share) => share.user.id)]);
    return accounts.filter((account) => !taken.has(account.id));
  }, [accounts, data]);

  async function addShare(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const result = await api.addShare(documentId, email, role);
      setData(result);
      setEmail('');
      setNotice(`${email} can ${role === 'editor' ? 'edit' : 'view'} this document.`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not share this document.');
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(userId: string, next: 'editor' | 'viewer') {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      setData(await api.updateShare(documentId, userId, next));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not update that role.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId: string) {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      setData(await api.removeShare(documentId, userId));
      setPendingRemove(null);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not remove access.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={`Share “${documentTitle}”`}
      subtitle="Only the owner can change who has access."
      onClose={onClose}
    >
      <div className="dialog-body">
        {loading ? <p className="muted">Loading people…</p> : null}
        {data ? (
          <ul className="people">
            <li className="person">
              <Avatar name={data.owner.name} initials={data.owner.initials} color={data.owner.color} />
              <div className="person-copy">
                <strong>{data.owner.name}</strong>
                <span>{data.owner.email}</span>
              </div>
              <span className="badge badge-owner">Owner</span>
            </li>
            {data.shares.map((share) => (
              <li className="person" key={share.user.id}>
                <Avatar name={share.user.name} initials={share.user.initials} color={share.user.color} />
                <div className="person-copy">
                  <strong>{share.user.name}</strong>
                  <span>{share.user.email}</span>
                </div>
                <select
                  aria-label={`Role for ${share.user.name}`}
                  value={share.role}
                  disabled={busy}
                  onChange={(event) => void changeRole(share.user.id, event.target.value as 'editor' | 'viewer')}
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                {pendingRemove === share.user.id ? (
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove(share.user.id)}>
                    Confirm
                  </button>
                ) : (
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setPendingRemove(share.user.id)}>
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : null}

        {data && candidates.length > 0 ? (
          <form className="share-add" onSubmit={(event) => void addShare(event)}>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                list="demo-accounts"
                type="email"
                required
                placeholder="name@ajaia-docs.demo"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <datalist id="demo-accounts">
                {candidates.map((account) => (
                  <option key={account.id} value={account.email}>
                    {account.name}
                  </option>
                ))}
              </datalist>
            </label>
            <label className="field role-field">
              <span className="field-label">Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value as 'editor' | 'viewer')}>
                <option value="editor">{roleLabel('editor')}</option>
                <option value="viewer">{roleLabel('viewer')}</option>
              </select>
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy || !email.trim()}>
              Share
            </button>
          </form>
        ) : null}
        {data && candidates.length === 0 ? (
          <p className="muted">Everyone in this demo already has access. Change a role above, or remove someone to invite them again.</p>
        ) : null}
        {data && candidates.length > 0 ? (
          <p className="muted">Pick a demo account, or type their email. Editors can change the writing. Viewers cannot.</p>
        ) : null}
        {notice ? <p className="form-success">{notice}</p> : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

function Avatar({ name, initials, color }: { name: string; initials: string; color: string }) {
  return (
    <span className="avatar" style={{ background: color }} aria-hidden="true" title={name}>
      {initials}
    </span>
  );
}
