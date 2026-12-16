export type PublicUser = {
  id: string;
  email: string;
  name: string;
  initials: string;
  color: string;
};

export type AccessRole = 'owner' | 'editor' | 'viewer';

export type DocumentSummary = {
  id: string;
  title: string;
  preview: string;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  role: AccessRole;
  owner: PublicUser;
};

export type DocumentDetail = DocumentSummary & {
  contentHtml: string;
  contentJson: unknown | null;
};

export type ShareGrant = {
  user: PublicUser;
  role: 'editor' | 'viewer';
  createdAt: string;
};

export type ShareList = {
  owner: PublicUser;
  shares: ShareGrant[];
};

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
