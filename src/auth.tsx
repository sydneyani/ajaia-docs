import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, setUnauthenticatedHandler } from './api';
import type { PublicUser } from './types';

type AuthValue = {
  user: PublicUser | null;
  ready: boolean;
  accounts: PublicUser[];
  accountsError: string | null;
  reloadAccounts: () => Promise<void>;
  login: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState<PublicUser[]>([]);
  const [accountsError, setAccountsError] = useState<string | null>(null);

  const reloadAccounts = useCallback(async () => {
    try {
      const result = await api.users();
      setAccounts(result.users);
      setAccountsError(null);
    } catch (error) {
      setAccountsError(error instanceof ApiError ? error.message : 'Could not load demo accounts.');
    }
  }, []);

  useEffect(() => {
    setUnauthenticatedHandler(() => setUser(null));
    return () => setUnauthenticatedHandler(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((result) => {
        if (!cancelled) setUser(result.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    void reloadAccounts();
    return () => {
      cancelled = true;
    };
  }, [reloadAccounts]);

  const login = useCallback(async (email: string) => {
    const result = await api.login(email);
    setUser(result.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, ready, accounts, accountsError, reloadAccounts, login, logout }),
    [user, ready, accounts, accountsError, reloadAccounts, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
