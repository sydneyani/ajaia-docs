import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from './api';
import { useAuth } from './auth';
import type { DocumentDetail, DocumentSummary } from './types';

export type UploadIntent = {
  mode: 'create' | 'import';
  documentId?: string;
  documentTitle?: string;
  onImported?: (document: DocumentDetail) => void;
};

type LibraryValue = {
  documents: DocumentSummary[];
  loading: boolean;
  query: string;
  setQuery: (query: string) => void;
  error: string | null;
  creating: boolean;
  refresh: () => Promise<void>;
  createDocument: () => Promise<void>;
  upload: UploadIntent | null;
  openUpload: (intent: UploadIntent) => void;
  closeUpload: () => void;
};

const LibraryContext = createContext<LibraryValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [upload, setUpload] = useState<UploadIntent | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setDocuments([]);
      return;
    }
    const result = await api.listDocuments();
    setDocuments(result.documents);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    refresh()
      .catch((cause) => {
        if (!cancelled) {
          setDocuments([]);
          setError(cause instanceof ApiError ? cause.message : 'Could not load documents.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const createDocument = useCallback(async () => {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      const result = await api.createDocument({ title: 'Untitled document' });
      await refresh();
      navigate(`/d/${result.document.id}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not create a document.');
    } finally {
      setCreating(false);
    }
  }, [creating, navigate, refresh]);

  const value = useMemo<LibraryValue>(
    () => ({
      documents,
      loading,
      query,
      setQuery,
      error,
      creating,
      refresh,
      createDocument,
      upload,
      openUpload: setUpload,
      closeUpload: () => setUpload(null),
    }),
    [documents, loading, query, error, creating, refresh, createDocument, upload],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error('useLibrary must be used within LibraryProvider');
  return value;
}
