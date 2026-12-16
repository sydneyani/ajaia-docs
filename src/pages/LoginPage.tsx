import { useState } from 'react';
import { ApiError } from '../api';
import { useAuth } from '../auth';
import { Mark } from '../components/Icons';

const BLURBS: Record<string, string> = {
  'sydney@ajaia-docs.demo': 'Product. Owns the brief and the candidate loop.',
  'maya@ajaia-docs.demo': 'Design. Edits the brief and owns the critique.',
  'alex@ajaia-docs.demo': 'Engineering. Owns the sharing notes.',
};

export function LoginPage() {
  const { accounts, accountsError, reloadAccounts, login } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(email: string) {
    setBusy(email);
    setError(null);
    try {
      await login(email);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not sign in.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="login">
      <section className="login-panel">
        <div className="login-brand">
          <Mark size={40} />
          <span>Ajaia Docs</span>
        </div>
        <h1>A shared writing desk with roles that hold.</h1>
        <p className="login-copy">
          Pick a person and the same permissions a reviewer will test are already in effect. No password, no signup, and no
          external account.
        </p>
        <ul className="login-points">
          <li>Rich text that saves while you write</li>
          <li>Word, Markdown, and plain text import</li>
          <li>Owner, editor, and viewer on every document</li>
        </ul>
      </section>
      <main className="login-main">
        <div className="login-card">
          <p className="eyebrow">Continue as</p>
          <h2>Choose a demo account</h2>
          {accountsError ? (
            <div className="form-error" role="alert">
              <p>{accountsError}</p>
              <button type="button" className="btn btn-secondary" onClick={() => void reloadAccounts()}>
                Try again
              </button>
            </div>
          ) : null}
          <div className="account-list">
            {accounts.map((account) => (
              <button
                type="button"
                key={account.id}
                className="account-btn"
                data-testid={`account-${account.email.split('@')[0]}`}
                onClick={() => void choose(account.email)}
                disabled={busy !== null}
              >
                <span className="avatar large" style={{ background: account.color }}>
                  {account.initials}
                </span>
                <span className="account-copy">
                  <span className="account-name">{busy === account.email ? 'Signing in…' : account.name}</span>
                  <span className="account-email">{account.email}</span>
                  <span className="account-blurb">{BLURBS[account.email] ?? 'Demo account'}</span>
                </span>
              </button>
            ))}
          </div>
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <p className="login-note">
            Sessions stay on this server. After you enter, every document request is checked against the owner, editors, and
            viewers. Supported uploads are .txt, .md, and .docx up to 5 MB.
          </p>
        </div>
      </main>
    </div>
  );
}
