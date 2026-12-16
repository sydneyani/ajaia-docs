export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_TITLE_LENGTH = 120;
export const MAX_CONTENT_CHARS = 500_000;
export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
export const COOKIE_NAME = 'ajaia_session';
export const SUPPORTED_EXTENSIONS = ['.txt', '.md', '.docx'] as const;

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];
