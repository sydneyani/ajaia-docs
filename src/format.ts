import type { DocumentSummary } from './types';

export function matchesDocument(doc: DocumentSummary, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [doc.title, doc.owner.name, doc.preview].some((value) => value.toLowerCase().includes(needle));
}

export function formatEdited(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'Edited';
  const minutes = Math.round((Date.now() - then) / 60000);
  if (minutes < 1) return 'Edited just now';
  if (minutes < 60) return `Edited ${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Edited ${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `Edited ${days}d ago`;
  return `Edited ${new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function roleLabel(role: 'owner' | 'editor' | 'viewer'): string {
  if (role === 'owner') return 'Owner';
  if (role === 'editor') return 'Editor';
  return 'Viewer';
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const FILE_EXTENSION = /\.(txt|md|docx)$/i;

export function fileProblem(file: File): string | null {
  if (!FILE_EXTENSION.test(file.name)) {
    return 'Choose a .txt, .md, or .docx file. Other formats are not supported.';
  }
  if (file.size === 0) {
    return 'This file is empty. Add some text and upload it again.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'This file is larger than the 5 MB limit.';
  }
  return null;
}
