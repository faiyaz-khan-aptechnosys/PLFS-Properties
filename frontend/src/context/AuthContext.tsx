
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { SessionUser } from '../types';
import { apiRequest } from '../utils/api';

export type AuthModalMode = 'login' | 'register' | 'agent' | 'admin';

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUser: (u: SessionUser | null) => void;
  logout: () => Promise<void>;
  authModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

interface AuthMeResponse {
  success: boolean;
  user: (Omit<Partial<SessionUser>, 'role'> & {
    id: string;
    name: string;
    email: string;
    role: string;
    savedPropertyIds?: string[];
  }) | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] =
    useState<AuthModalMode>('login');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (
      message: string,
      tone: 'success' | 'error' | 'info' = 'success'
    ) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);

      setToasts((prev) => [...prev, { id, message, tone }]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<AuthMeResponse>('/api/auth/me');

      if (!data.user) {
        setUser(null);
        return;
      }

      const backendUser = data.user;

      const normalizedUser = {
        ...backendUser,
        role:
          backendUser.role === 'user'
            ? 'customer'
            : backendUser.role,
        savedPropertyIds: backendUser.savedPropertyIds ?? [],
      } as SessionUser;

      setUser(normalizedUser);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      setUser(null);
      notify('Signed out successfully', 'info');
    }
  }, [notify]);

  const openAuthModal = useCallback(
    (mode: AuthModalMode = 'login') => {
      setAuthModalMode(mode);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshUser,
        setUser,
        logout,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        notify,
      }}
    >
      {children}

      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-lg px-4 py-3 text-sm font-medium shadow-lg border transition-all ${
              t.tone === 'error'
                ? 'bg-red-50 text-red-900 border-red-200'
                : t.tone === 'info'
                  ? 'bg-neutral-900 text-white border-neutral-800'
                  : 'bg-[#0b4f28] text-white border-[#063b1d]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return ctx;
}
