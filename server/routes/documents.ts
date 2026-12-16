import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { currentUser } from '../auth.js';
import {
  deleteDocument,
  deleteShare,
  findShare,
  findUserByEmail,
  getDocumentAccess,
  insertDocument,
  insertShare,
  listDocumentsForUser,
  listShares,
  updateDocument,
  updateShareRole,
  type Access,
} from '../db.js';
import { HttpError } from '../errors.js';
import { presentDocument, presentShare, presentSummary, presentUser } from '../present.js';
import { validateContent, validateEmail, validateShareRole, validateTitle } from '../validate.js';

export function documentsRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const user = currentUser(req);
    const documents = listDocumentsForUser(db, user.id).map((entry) =>
      presentSummary(entry.document, entry.owner, entry.role),
    );
    res.json({ documents });
  });

  router.post('/', (req, res) => {
    const user = currentUser(req);
    const body = asObject(req.body);
    const title = body.title === undefined ? 'Untitled document' : validateTitle(body.title);
    const hasContent = body.contentHtml !== undefined || body.contentJson !== undefined;
    const content = hasContent
      ? validateContent(body.contentHtml, body.contentJson, Object.prototype.hasOwnProperty.call(body, 'contentJson'))
      : { html: '<p></p>', json: null };
    const id = randomUUID();
    const now = new Date().toISOString();
    insertDocument(db, {
      id,
      title,
      contentHtml: content.html || '<p></p>',
      contentJson: content.json,
      ownerId: user.id,
      now,
    });
    const access = mustAccess(getDocumentAccess(db, id, user.id));
    res.status(201).json({ document: presentDocument(access.document, access.owner, access.role) });
  });

  router.get('/:id', (req, res) => {
    const user = currentUser(req);
    const access = requireRead(getDocumentAccess(db, req.params.id, user.id));
    res.json({ document: presentDocument(access.document, access.owner, access.role) });
  });

  router.patch('/:id', (req, res) => {
    const user = currentUser(req);
    const access = requireRead(getDocumentAccess(db, req.params.id, user.id));
    const body = asObject(req.body);
    const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
    const hasHtml = Object.prototype.hasOwnProperty.call(body, 'contentHtml');
    const hasJson = Object.prototype.hasOwnProperty.call(body, 'contentJson');
    if (!hasTitle && !hasHtml && !hasJson) {
      throw new HttpError(400, 'Provide a title or document content to update.');
    }
    if (hasTitle && access.role !== 'owner') {
      throw new HttpError(403, 'Only the owner can rename this document.');
    }
    if ((hasHtml || hasJson) && access.role === 'viewer') {
      throw new HttpError(403, 'You have view-only access to this document.');
    }

    const fields: { title?: string; contentHtml?: string; contentJson?: string | null } = {};
    if (hasTitle) fields.title = validateTitle(body.title);
    if (hasHtml || hasJson) {
      const content = validateContent(body.contentHtml, body.contentJson, hasJson);
      fields.contentHtml = content.html;
      fields.contentJson = content.json;
    }
    updateDocument(db, access.document.id, fields, new Date().toISOString());
    const fresh = mustAccess(getDocumentAccess(db, access.document.id, user.id));
    res.json({ document: presentDocument(fresh.document, fresh.owner, fresh.role) });
  });

  router.delete('/:id', (req, res) => {
    const user = currentUser(req);
    const access = requireRead(getDocumentAccess(db, req.params.id, user.id));
    if (access.role !== 'owner') {
      throw new HttpError(403, 'Only the owner can delete this document.');
    }
    deleteDocument(db, access.document.id);
    res.status(204).end();
  });

  router.get('/:id/shares', (req, res) => {
    const user = currentUser(req);
    const access = requireOwner(getDocumentAccess(db, req.params.id, user.id));
    res.json({
      owner: presentUser(access.owner),
      shares: listShares(db, access.document.id).map(presentShare),
    });
  });

  router.post('/:id/shares', (req, res) => {
    const user = currentUser(req);
    const access = requireOwner(getDocumentAccess(db, req.params.id, user.id));
    const body = asObject(req.body);
    const email = validateEmail(body.email);
    const role = validateShareRole(body.role);
    const target = findUserByEmail(db, email);
    if (!target) {
      throw new HttpError(400, 'No Ajaia Docs account uses that email. Pick one of the demo accounts.');
    }
    if (target.id === access.document.ownerId) {
      throw new HttpError(400, 'The owner already has access to this document.');
    }
    if (findShare(db, access.document.id, target.id)) {
      throw new HttpError(409, 'This person already has access. Update their role instead.');
    }
    insertShare(db, access.document.id, target.id, role, new Date().toISOString());
    res.status(201).json({
      owner: presentUser(access.owner),
      shares: listShares(db, access.document.id).map(presentShare),
    });
  });

  router.patch('/:id/shares/:userId', (req, res) => {
    const user = currentUser(req);
    const access = requireOwner(getDocumentAccess(db, req.params.id, user.id));
    const body = asObject(req.body);
    const role = validateShareRole(body.role);
    if (req.params.userId === access.document.ownerId) {
      throw new HttpError(400, 'The owner’s role cannot be changed.');
    }
    if (!findShare(db, access.document.id, req.params.userId)) {
      throw new HttpError(404, 'That person does not have access.');
    }
    updateShareRole(db, access.document.id, req.params.userId, role);
    res.json({
      owner: presentUser(access.owner),
      shares: listShares(db, access.document.id).map(presentShare),
    });
  });

  router.delete('/:id/shares/:userId', (req, res) => {
    const user = currentUser(req);
    const access = requireOwner(getDocumentAccess(db, req.params.id, user.id));
    if (req.params.userId === access.document.ownerId) {
      throw new HttpError(400, 'The owner cannot be removed.');
    }
    if (!findShare(db, access.document.id, req.params.userId)) {
      throw new HttpError(404, 'That person does not have access.');
    }
    deleteShare(db, access.document.id, req.params.userId);
    res.json({
      owner: presentUser(access.owner),
      shares: listShares(db, access.document.id).map(presentShare),
    });
  });

  return router;
}

function asObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  return body as Record<string, unknown>;
}

function requireRead(access: Access): Extract<Access, { kind: 'ok' }> {
  if (access.kind === 'missing') {
    throw new HttpError(404, 'That document could not be found.');
  }
  if (access.kind === 'forbidden') {
    throw new HttpError(403, 'You do not have access to this document.');
  }
  return access;
}

function requireOwner(access: Access): Extract<Access, { kind: 'ok' }> {
  const readable = requireRead(access);
  if (readable.role !== 'owner') {
    throw new HttpError(403, 'Only the owner can change sharing.');
  }
  return readable;
}

function mustAccess(access: Access): Extract<Access, { kind: 'ok' }> {
  if (access.kind !== 'ok') {
    throw new HttpError(500, 'The document could not be loaded after it was saved.');
  }
  return access;
}
