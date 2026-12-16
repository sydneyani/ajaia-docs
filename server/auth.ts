import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { NextFunction, Request, Response } from 'express';
import { COOKIE_NAME, SESSION_MS } from './constants.js';
import {
  createSession,
  deleteExpiredSessions,
  deleteSession,
  userFromSession,
  type User,
} from './db.js';
import { HttpError } from './errors.js';

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MS,
    secure: process.env.COOKIE_SECURE === '1',
  };
}

export function readSessionToken(req: Request): string | null {
  const token = req.cookies?.[COOKIE_NAME];
  return typeof token === 'string' && token.length > 0 ? token : null;
}

export function attachUser(db: DatabaseSync) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = readSessionToken(req);
    if (!token) {
      req.user = null;
      next();
      return;
    }
    const user = userFromSession(db, hashToken(token), new Date().toISOString());
    req.user = user ?? null;
    next();
  };
}

export function requireUser(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(403).json({ error: 'Sign in to continue.', code: 'UNAUTHENTICATED' });
    return;
  }
  next();
}

export function currentUser(req: Request): User {
  if (!req.user) {
    throw new HttpError(403, 'Sign in to continue.', 'UNAUTHENTICATED');
  }
  return req.user;
}

export function issueSession(db: DatabaseSync, res: Response, user: User, previousToken: string | null): void {
  const now = new Date();
  deleteExpiredSessions(db, now.toISOString());
  if (previousToken) {
    deleteSession(db, hashToken(previousToken));
  }
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(now.getTime() + SESSION_MS);
  createSession(db, randomUUID(), user.id, hashToken(token), now.toISOString(), expires.toISOString());
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

export function clearSession(db: DatabaseSync, req: Request, res: Response): void {
  const token = readSessionToken(req);
  if (token) deleteSession(db, hashToken(token));
  res.clearCookie(COOKIE_NAME, { path: '/' });
}
