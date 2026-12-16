import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { clearSession, currentUser, issueSession, readSessionToken } from '../auth.js';
import { findUserByEmail, listUsers } from '../db.js';
import { HttpError } from '../errors.js';
import { presentUser } from '../present.js';
import { validateEmail } from '../validate.js';

export function authRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/me', (req, res) => {
    const user = currentUser(req);
    res.json({ user: presentUser(user) });
  });

  router.post('/login', (req, res) => {
    const body = asObject(req.body);
    const email = validateEmail(body.email);
    const user = findUserByEmail(db, email);
    if (!user) {
      throw new HttpError(400, 'No demo account uses that email.');
    }
    issueSession(db, res, user, readSessionToken(req));
    res.json({ user: presentUser(user) });
  });

  router.post('/logout', (req, res) => {
    clearSession(db, req, res);
    res.status(204).end();
  });

  return router;
}

export function usersRouter(db: DatabaseSync): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    res.json({ users: listUsers(db).map(presentUser) });
  });
  return router;
}

function asObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}
