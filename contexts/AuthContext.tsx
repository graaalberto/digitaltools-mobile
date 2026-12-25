import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, onSessionInvalidated } from '@/services/api';
import { fetchMe, loginMobile, logoutAllDevices, logoutMobile } from '@/services/auth';
import { clearAccessToken, getAccessToken } from '@/services/storage';
import type { PublicUser } from '@/types';

interface AuthContextValue {
  user: PublicUser | null;
  sessionExpiresAt: string | null;
  isLoading: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) {
      setUser(null);
      setSessionExpiresAt(null);
      return;
    }

    try {
      const data = await fetchMe();
      setUser(data.user);
      setSessionExpiresAt(data.sessionExpiresAt);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.code === 'ACCOUNT_BLOCKED')) {
        await clearAccessToken();
        setUser(null);
        setSessionExpiresAt(null);
        setSessionNotice(err.message);
      }
      // Em caso de falha temporária de rede, não apaga o token automaticamente;
      // o ecrã de offline/erro impedirá uso sem validação do servidor.
      throw err;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setUser(null);
          return;
        }
        const data = await fetchMe();
        if (active) {
          setUser(data.user);
          setSessionExpiresAt(data.sessionExpiresAt);
        }
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.code === 'ACCOUNT_BLOCKED')) {
          await clearAccessToken();
          if (active) {
            setUser(null);
            setSessionExpiresAt(null);
            setSessionNotice(err.message);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return onSessionInvalidated((_reason, message) => {
      setUser(null);
      setSessionExpiresAt(null);
      setSessionNotice(message);
      queryClient.clear();
    });
  }, [queryClient]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const data = await loginMobile(identifier, password);
      setUser(data.user);
      setSessionExpiresAt(data.expiresAt);
      setSessionNotice(null);
      queryClient.clear();
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await logoutMobile();
    setUser(null);
    setSessionExpiresAt(null);
    queryClient.clear();
  }, [queryClient]);

  const logoutAll = useCallback(async () => {
    await logoutAllDevices();
    setUser(null);
    setSessionExpiresAt(null);
    queryClient.clear();
  }, [queryClient]);

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  const value = useMemo(
    () => ({
      user,
      sessionExpiresAt,
      isLoading,
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
      logoutAll,
      refreshUser,
    }),
    [user, sessionExpiresAt, isLoading, sessionNotice, clearSessionNotice, login, logout, logoutAll, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return ctx;
}
