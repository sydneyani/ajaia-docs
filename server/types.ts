import type { User } from './db.js';

declare global {
  namespace Express {
    interface Request {
      user: User | null;
    }
  }
}

export {};
