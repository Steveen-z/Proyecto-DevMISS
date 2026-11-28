'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { LoginInput, RegisterInput, User } from '@/domain/entities/User';
import { sessionStore, useCases } from '@/infrastructure/di/container';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput & { confirmPassword: string }) => Promise<User>;
  logout: () => Promise<void>;
  /** Vuelve a pedir el usuario al backend (ej. después de un cambio de rol). */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser(await useCases.getCurrentUser.execute(sessionStore.getToken()));
    } catch {
      sessionStore.clear();
      setUser(null);
    }
  }, []);

  // Restaurar la sesión (cookie HttpOnly o sesión de prueba) al cargar la app.
  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const login = useCallback(async (input: LoginInput) => {
    const session = await useCases.login.execute(input);
    sessionStore.save(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (input: RegisterInput & { confirmPassword: string }) => {
    const session = await useCases.register.execute(input);
    sessionStore.save(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    await useCases.logout.execute();
    sessionStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
