import type { AccessRole, DocumentRecord, ShareGrant, User } from './db.js';
import { previewText, wordCount } from './sanitize.js';

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  initials: string;
  color: string;
};

export function presentUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    initials: user.initials,
    color: user.color,
  };
}

export function presentSummary(document: DocumentRecord, owner: User, role: AccessRole) {
  return {
    id: document.id,
    title: document.title,
    preview: previewText(document.contentHtml),
    wordCount: wordCount(document.contentHtml),
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    role,
    owner: presentUser(owner),
  };
}

export function presentDocument(document: DocumentRecord, owner: User, role: AccessRole) {
  return {
    ...presentSummary(document, owner, role),
    contentHtml: document.contentHtml,
    contentJson: document.contentJson,
  };
}

export function presentShare(grant: ShareGrant) {
  return {
    user: presentUser(grant.user),
    role: grant.role,
    createdAt: grant.createdAt,
  };
}
