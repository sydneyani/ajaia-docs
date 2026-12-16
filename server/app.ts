import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { attachUser, requireUser } from './auth.js';
import { openDatabase } from './db.js';
import { errorHandler } from './errors.js';
import { authRouter, usersRouter } from './routes/auth.js';
import { documentsRouter } from './routes/documents.js';
import { uploadsRouter } from './routes/uploads.js';
import './types.js';

export type AppHandle = {
  app: Express;
  db: DatabaseSync;
  dbPath: string;
  close: () => void;
};

export function createApp(options: { dbPath?: string; serveStatic?: boolean } = {}): AppHandle {
  const { db, dbPath } = openDatabase(options.dbPath);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "script-src 'self'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com data:",
          "img-src 'self' data:",
          "connect-src 'self'",
          "base-uri 'self'",
          "frame-ancestors 'none'",
          "object-src 'none'",
        ].join('; '),
      );
    }
    next();
  });

  const api = express.Router();
  api.use(express.json({ limit: '2mb' }));
  api.use(cookieParser());
  api.use(attachUser(db));

  api.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  api.use('/auth', authRouter(db));
  api.use('/users', usersRouter(db));
  api.use('/documents', requireUser, documentsRouter(db));
  api.use('/uploads', requireUser, uploadsRouter(db));
  api.use((_req, res) => {
    res.status(404).json({ error: 'Not found.', code: 'NOT_FOUND' });
  });
  app.use('/api', api);

  const serveStatic = options.serveStatic ?? process.env.NODE_ENV === 'production';
  if (serveStatic) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const dist = path.resolve(here, '../dist');
    if (fs.existsSync(path.join(dist, 'index.html'))) {
      app.use(express.static(dist, { index: false, maxAge: '1d' }));
      app.get('*', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(dist, 'index.html'), (error) => {
          if (error) next(error);
        });
      });
    }
  }

  app.use(errorHandler);

  return {
    app,
    db,
    dbPath,
    close: () => db.close(),
  };
}
