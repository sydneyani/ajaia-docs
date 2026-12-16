import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import multer from 'multer';
import { currentUser } from '../auth.js';
import { MAX_UPLOAD_BYTES } from '../constants.js';
import { assertReadableText, assertSupportedExtension, convertToHtml, titleFromFilename } from '../convert.js';
import { getDocumentAccess, insertDocument, updateDocument, type Access } from '../db.js';
import { asyncHandler, HttpError } from '../errors.js';
import { presentDocument } from '../present.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
});

export function uploadsRouter(db: DatabaseSync): Router {
  const router = Router();

  router.post(
    '/',
    (req, res, next) => {
      upload.single('file')(req, res, (error: unknown) => {
        if (!error) {
          next();
          return;
        }
        const code = (error as { code?: string }).code;
        if (code === 'LIMIT_FILE_SIZE') {
          next(new HttpError(413, 'This file is larger than the 5 MB limit.'));
          return;
        }
        next(new HttpError(400, 'Could not read the uploaded file.'));
      });
    },
    asyncHandler(async (req, res) => {
      const user = currentUser(req);
      const mode = String(req.body?.mode ?? 'create').trim().toLowerCase();
      if (mode !== 'create' && mode !== 'import') {
        throw new HttpError(400, 'Upload mode must be create or import.');
      }
      if (!req.file) {
        throw new HttpError(400, 'Choose a file to upload.');
      }
      if (req.file.size === 0 || req.file.buffer.length === 0) {
        throw new HttpError(400, 'This file is empty. Add some text and upload it again.');
      }

      const filename = req.file.originalname || 'upload';
      const ext = assertSupportedExtension(filename);
      const html = await convertToHtml(ext, req.file.buffer);
      assertReadableText(html);
      const now = new Date().toISOString();

      if (mode === 'create') {
        const id = randomUUID();
        insertDocument(db, {
          id,
          title: titleFromFilename(filename),
          contentHtml: html,
          contentJson: null,
          ownerId: user.id,
          now,
        });
        const access = mustAccess(getDocumentAccess(db, id, user.id));
        res.status(201).json({
          mode,
          document: presentDocument(access.document, access.owner, access.role),
        });
        return;
      }

      const documentId = typeof req.body?.documentId === 'string' ? req.body.documentId.trim() : '';
      if (!documentId) {
        throw new HttpError(400, 'Choose a document to import into.');
      }
      const access = getDocumentAccess(db, documentId, user.id);
      if (access.kind === 'missing') {
        throw new HttpError(404, 'That document could not be found.');
      }
      if (access.kind === 'forbidden') {
        throw new HttpError(403, 'You do not have access to this document.');
      }
      if (access.role === 'viewer') {
        throw new HttpError(403, 'You have view-only access to this document.');
      }
      updateDocument(db, access.document.id, { contentHtml: html, contentJson: null }, now);
      const fresh = mustAccess(getDocumentAccess(db, access.document.id, user.id));
      res.json({
        mode,
        document: presentDocument(fresh.document, fresh.owner, fresh.role),
      });
    }),
  );

  return router;
}

function mustAccess(access: Access): Extract<Access, { kind: 'ok' }> {
  if (access.kind !== 'ok') {
    throw new HttpError(500, 'The document could not be loaded after it was saved.');
  }
  return access;
}
