import type { DocumentDetail, DocumentSummary, PublicUser, ShareList } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let onUnauthenticated: (() => void) | null = null;

export function setUnauthenticatedHandler(handler: () => void): void {
  onUnauthenticated = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.', 'NETWORK');
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: { error?: string; code?: string } = {};
  if (text) {
    try {
      data = JSON.parse(text) as { error?: string; code?: string };
    } catch {
      if (!response.ok) {
        throw new ApiError(response.status, 'The server returned an unexpected response.', 'BAD_RESPONSE');
      }
    }
  }

  if (!response.ok) {
    const error = new ApiError(response.status, data.error || 'Request failed.', data.code || 'ERROR');
    if (error.code === 'UNAUTHENTICATED') onUnauthenticated?.();
    throw error;
  }

  return data as T;
}

export const api = {
  users: () => request<{ users: PublicUser[] }>('/api/users'),
  me: () => request<{ user: PublicUser }>('/api/auth/me'),
  login: (email: string) =>
    request<{ user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  listDocuments: () => request<{ documents: DocumentSummary[] }>('/api/documents'),
  getDocument: (id: string) => request<{ document: DocumentDetail }>(`/api/documents/${id}`),
  createDocument: (body: { title?: string; contentHtml?: string }) =>
    request<{ document: DocumentDetail }>('/api/documents', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateDocument: (
    id: string,
    body: { title?: string; contentHtml?: string; contentJson?: unknown },
  ) =>
    request<{ document: DocumentDetail }>(`/api/documents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteDocument: (id: string) => request<void>(`/api/documents/${id}`, { method: 'DELETE' }),
  shares: (id: string) => request<ShareList>(`/api/documents/${id}/shares`),
  addShare: (id: string, email: string, role: 'editor' | 'viewer') =>
    request<ShareList>(`/api/documents/${id}/shares`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    }),
  updateShare: (id: string, userId: string, role: 'editor' | 'viewer') =>
    request<ShareList>(`/api/documents/${id}/shares/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  removeShare: (id: string, userId: string) =>
    request<ShareList>(`/api/documents/${id}/shares/${userId}`, { method: 'DELETE' }),
  upload: (file: File, mode: 'create' | 'import', documentId?: string) => {
    const body = new FormData();
    body.append('file', file);
    body.append('mode', mode);
    if (documentId) body.append('documentId', documentId);
    return request<{ document: DocumentDetail; mode: 'create' | 'import' }>('/api/uploads', {
      method: 'POST',
      body,
    });
  },
};
