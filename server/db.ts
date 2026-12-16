import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { seedIfEmpty } from './seed.js';

export type User = {
  id: string;
  email: string;
  name: string;
  initials: string;
  color: string;
};

export type ShareRole = 'editor' | 'viewer';
export type AccessRole = 'owner' | ShareRole;

export type DocumentRecord = {
  id: string;
  title: string;
  contentHtml: string;
  contentJson: unknown | null;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

export type Access =
  | { kind: 'ok'; role: AccessRole; document: DocumentRecord; owner: User }
  | { kind: 'missing' }
  | { kind: 'forbidden' };

export type ListedDocument = {
  document: DocumentRecord;
  owner: User;
  role: AccessRole;
};

export type ShareGrant = {
  user: User;
  role: ShareRole;
  createdAt: string;
};

type Row = Record<string, unknown>;

export function resolveDbPath(explicit?: string): string {
  if (explicit) {
    fs.mkdirSync(path.dirname(path.resolve(explicit)), { recursive: true });
    return path.resolve(explicit);
  }
  if (process.env.DB_PATH) {
    const dbPath = path.resolve(process.env.DB_PATH);
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    return dbPath;
  }
  const dir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'ajaia.db');
}

export function openDatabase(explicitPath?: string): { db: DatabaseSync; dbPath: string } {
  const dbPath = resolveDbPath(explicitPath);
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 3000');
  migrate(db);
  seedIfEmpty(db);
  return { db, dbPath };
}

function migrate(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      initials TEXT NOT NULL,
      color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content_html TEXT NOT NULL,
      content_json TEXT,
      owner_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shares (
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
      created_at TEXT NOT NULL,
      PRIMARY KEY (document_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
    CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at);
    CREATE INDEX IF NOT EXISTS idx_shares_user ON shares(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_hash ON sessions(token_hash);
  `);
}

function one(db: DatabaseSync, sql: string, ...params: Array<string | number | null>): Row | undefined {
  const row = db.prepare(sql).get(...params) as Row | undefined;
  return row ? { ...row } : undefined;
}

function many(db: DatabaseSync, sql: string, ...params: Array<string | number | null>): Row[] {
  return (db.prepare(sql).all(...params) as Row[]).map((row) => ({ ...row }));
}

function run(db: DatabaseSync, sql: string, ...params: Array<string | number | null>): void {
  db.prepare(sql).run(...params);
}

function readString(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== 'string') {
    throw new Error(`Expected ${key} to be text`);
  }
  return value;
}

function readNullableString(row: Row, key: string): string | null {
  const value = row[key];
  if (value == null) return null;
  if (typeof value !== 'string') {
    throw new Error(`Expected ${key} to be text`);
  }
  return value;
}

function parseJson(value: string | null): unknown | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function mapUser(row: Row, idKey = 'id'): User {
  return {
    id: readString(row, idKey),
    email: readString(row, 'email'),
    name: readString(row, 'name'),
    initials: readString(row, 'initials'),
    color: readString(row, 'color'),
  };
}

function mapDocument(row: Row): DocumentRecord {
  return {
    id: readString(row, 'id'),
    title: readString(row, 'title'),
    contentHtml: readString(row, 'content_html'),
    contentJson: parseJson(readNullableString(row, 'content_json')),
    ownerId: readString(row, 'owner_id'),
    createdAt: readString(row, 'created_at'),
    updatedAt: readString(row, 'updated_at'),
  };
}

const DOCUMENT_COLUMNS = `
  d.id, d.title, d.content_html, d.content_json, d.owner_id, d.created_at, d.updated_at,
  u.id AS user_id, u.email, u.name, u.initials, u.color
`;

export function listUsers(db: DatabaseSync): User[] {
  return many(db, 'SELECT id, email, name, initials, color FROM users ORDER BY sort_order ASC, name ASC').map((row) =>
    mapUser(row),
  );
}

export function findUserByEmail(db: DatabaseSync, email: string): User | undefined {
  const row = one(db, 'SELECT id, email, name, initials, color FROM users WHERE email = ?', email);
  return row ? mapUser(row) : undefined;
}

export function findUserById(db: DatabaseSync, id: string): User | undefined {
  const row = one(db, 'SELECT id, email, name, initials, color FROM users WHERE id = ?', id);
  return row ? mapUser(row) : undefined;
}

export function userFromSession(db: DatabaseSync, tokenHash: string, nowIso: string): User | undefined {
  const row = one(
    db,
    `SELECT u.id, u.email, u.name, u.initials, u.color
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    tokenHash,
    nowIso,
  );
  return row ? mapUser(row) : undefined;
}

export function createSession(db: DatabaseSync, id: string, userId: string, tokenHash: string, createdAt: string, expiresAt: string): void {
  run(
    db,
    `INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)`,
    id,
    userId,
    tokenHash,
    createdAt,
    expiresAt,
  );
}

export function deleteSession(db: DatabaseSync, tokenHash: string): void {
  run(db, 'DELETE FROM sessions WHERE token_hash = ?', tokenHash);
}

export function deleteExpiredSessions(db: DatabaseSync, nowIso: string): void {
  run(db, 'DELETE FROM sessions WHERE expires_at <= ?', nowIso);
}

export function listDocumentsForUser(db: DatabaseSync, userId: string): ListedDocument[] {
  const rows = many(
    db,
    `SELECT ${DOCUMENT_COLUMNS},
        CASE WHEN d.owner_id = ? THEN 'owner' ELSE s.role END AS access_role
     FROM documents d
     JOIN users u ON u.id = d.owner_id
     LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = ?
     WHERE d.owner_id = ? OR s.user_id IS NOT NULL
     ORDER BY d.updated_at DESC, d.title COLLATE NOCASE ASC`,
    userId,
    userId,
    userId,
  );
  return rows.map((row) => {
    const role = readString(row, 'access_role');
    if (role !== 'owner' && role !== 'editor' && role !== 'viewer') {
      throw new Error('Unexpected access role');
    }
    return { document: mapDocument(row), owner: mapUser(row, 'user_id'), role };
  });
}

export function getDocumentAccess(db: DatabaseSync, documentId: string, userId: string): Access {
  const row = one(
    db,
    `SELECT ${DOCUMENT_COLUMNS}
     FROM documents d
     JOIN users u ON u.id = d.owner_id
     WHERE d.id = ?`,
    documentId,
  );
  if (!row) return { kind: 'missing' };
  const document = mapDocument(row);
  const owner = mapUser(row, 'user_id');
  if (document.ownerId === userId) {
    return { kind: 'ok', role: 'owner', document, owner };
  }
  const share = one(db, 'SELECT role FROM shares WHERE document_id = ? AND user_id = ?', documentId, userId);
  if (!share) return { kind: 'forbidden' };
  const role = readString(share, 'role');
  if (role !== 'editor' && role !== 'viewer') return { kind: 'forbidden' };
  return { kind: 'ok', role, document, owner };
}

export function insertDocument(
  db: DatabaseSync,
  input: {
    id: string;
    title: string;
    contentHtml: string;
    contentJson: string | null;
    ownerId: string;
    now: string;
  },
): void {
  run(
    db,
    `INSERT INTO documents (id, title, content_html, content_json, owner_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.title,
    input.contentHtml,
    input.contentJson,
    input.ownerId,
    input.now,
    input.now,
  );
}

export function updateDocument(
  db: DatabaseSync,
  id: string,
  fields: { title?: string; contentHtml?: string; contentJson?: string | null },
  now: string,
): void {
  const sets: string[] = [];
  const params: Array<string | null> = [];
  if (fields.title !== undefined) {
    sets.push('title = ?');
    params.push(fields.title);
  }
  if (fields.contentHtml !== undefined) {
    sets.push('content_html = ?');
    params.push(fields.contentHtml);
  }
  if (fields.contentJson !== undefined) {
    sets.push('content_json = ?');
    params.push(fields.contentJson);
  }
  sets.push('updated_at = ?');
  params.push(now);
  params.push(id);
  run(db, `UPDATE documents SET ${sets.join(', ')} WHERE id = ?`, ...params);
}

export function deleteDocument(db: DatabaseSync, id: string): void {
  run(db, 'DELETE FROM documents WHERE id = ?', id);
}

export function listShares(db: DatabaseSync, documentId: string): ShareGrant[] {
  return many(
    db,
    `SELECT u.id, u.email, u.name, u.initials, u.color, s.role, s.created_at
     FROM shares s
     JOIN users u ON u.id = s.user_id
     WHERE s.document_id = ?
     ORDER BY u.name COLLATE NOCASE ASC`,
    documentId,
  ).map((row) => {
    const role = readString(row, 'role');
    if (role !== 'editor' && role !== 'viewer') {
      throw new Error('Unexpected share role');
    }
    return { user: mapUser(row), role, createdAt: readString(row, 'created_at') };
  });
}

export function findShare(db: DatabaseSync, documentId: string, userId: string): ShareRole | undefined {
  const row = one(db, 'SELECT role FROM shares WHERE document_id = ? AND user_id = ?', documentId, userId);
  if (!row) return undefined;
  const role = readString(row, 'role');
  return role === 'editor' || role === 'viewer' ? role : undefined;
}

export function insertShare(db: DatabaseSync, documentId: string, userId: string, role: ShareRole, now: string): void {
  run(db, 'INSERT INTO shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)', documentId, userId, role, now);
}

export function updateShareRole(db: DatabaseSync, documentId: string, userId: string, role: ShareRole): void {
  run(db, 'UPDATE shares SET role = ? WHERE document_id = ? AND user_id = ?', role, documentId, userId);
}

export function deleteShare(db: DatabaseSync, documentId: string, userId: string): void {
  run(db, 'DELETE FROM shares WHERE document_id = ? AND user_id = ?', documentId, userId);
}
