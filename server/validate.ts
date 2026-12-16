import { MAX_CONTENT_CHARS, MAX_TITLE_LENGTH } from './constants.js';
import { HttpError } from './errors.js';
import { sanitizeRichText } from './sanitize.js';

export function validateTitle(value: unknown): string {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Title must be text.');
  }
  const title = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!title) {
    throw new HttpError(400, 'Title cannot be empty.');
  }
  if (title.length > MAX_TITLE_LENGTH) {
    throw new HttpError(400, `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }
  return title;
}

export function validateContent(html: unknown, json: unknown, jsonProvided: boolean): { html: string; json: string | null } {
  if (typeof html !== 'string') {
    throw new HttpError(400, 'Document content must be HTML text.');
  }
  if (html.length > MAX_CONTENT_CHARS) {
    throw new HttpError(413, 'Document is too large to save.');
  }
  const clean = sanitizeRichText(html);
  if (!jsonProvided || json == null) {
    return { html: clean, json: null };
  }
  if (typeof json !== 'object' || Array.isArray(json)) {
    throw new HttpError(400, 'Document JSON must be an object.');
  }
  const encoded = JSON.stringify(json);
  if (encoded.length > MAX_CONTENT_CHARS) {
    throw new HttpError(413, 'Document is too large to save.');
  }
  return { html: clean, json: encoded };
}

export function validateEmail(value: unknown): string {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Enter an email address.');
  }
  const email = value.trim().toLowerCase();
  if (!email || email.length > 200 || !email.includes('@')) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  return email;
}

export function validateShareRole(value: unknown): 'editor' | 'viewer' {
  if (value !== 'editor' && value !== 'viewer') {
    throw new HttpError(400, 'Role must be editor or viewer.');
  }
  return value;
}
