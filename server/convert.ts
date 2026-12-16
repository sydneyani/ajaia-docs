import path from 'node:path';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { SUPPORTED_EXTENSIONS, type SupportedExtension } from './constants.js';
import { HttpError } from './errors.js';
import { escapeHtml, plainText, sanitizeRichText } from './sanitize.js';

export function extensionOf(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? filename;
  return path.extname(base.trim()).toLowerCase();
}

export function assertSupportedExtension(filename: string): SupportedExtension {
  const ext = extensionOf(filename);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new HttpError(
      400,
      'Choose a .txt, .md, or .docx file. Other formats are not supported.',
    );
  }
  return ext as SupportedExtension;
}

export function titleFromFilename(filename: string): string {
  const base = (filename.split(/[/\\]/).pop() ?? 'Imported document').trim();
  const stripped = base.replace(/\.(txt|md|docx)$/i, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  const clean = stripped.replace(/\s+/g, ' ');
  if (!clean || clean === '.' || clean === '..') return 'Imported document';
  return clean.slice(0, 120);
}

export function textToHtml(text: string): string {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return '';
  return normalized
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export async function convertToHtml(ext: SupportedExtension, buffer: Buffer): Promise<string> {
  if (ext === '.txt') {
    return sanitizeRichText(textToHtml(buffer.toString('utf8')));
  }

  if (ext === '.md') {
    const source = buffer.toString('utf8').replace(/^\uFEFF/, '');
    const parsed = marked.parse(source, { async: false, gfm: true });
    const html = typeof parsed === 'string' ? parsed : await parsed;
    return sanitizeRichText(html);
  }

  try {
    const result = await mammoth.convertToHtml({ buffer }, { styleMap: ['u => u'] });
    return sanitizeRichText(result.value);
  } catch {
    throw new HttpError(400, 'This Word document could not be read. Try exporting it as .docx again.');
  }
}

export function assertReadableText(html: string): void {
  if (!plainText(html)) {
    throw new HttpError(400, 'This file has no readable text. Add content and try again.');
  }
}
