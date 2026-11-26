'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { fetchApi } from './api';

/** Pages anyone can open without signing in: the home page, sign-in and register. */
const PUBLIC_PATHS = ['/', '/login', '/register'];
/** The signed-in staff start page (the home page `/` is the public website). */
export const DASHBOARD_PATH = '/dashboard';

/** Where a user lands after signing in: players go straight to their own ledger. */
export const homePathFor = (user?: { role?: string; playerId?: string } | null) =>
  user?.role === 'player' && user.playerId ? `/players/${user.playerId}` : DASHBOARD_PATH;

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'super_admin' | 'admin' | 'captain' | 'treasurer' | 'viewer' | 'player' | string;
  /** The app asks this user to choose a new password (see passwordNotice for why). */
  mustChangePassword?: boolean;
  /**
   * Why: 'default' = a common/default password anyone could guess (e.g. "password123");
   * 'set_by_staff' = a captain or admin chose it.
   */
  passwordNotice?: 'default' | 'set_by_staff' | null;
  tenantId?: string;
  playerId?: string;
  player?: {
    id: string;
    name: string;
    jerseyNumber?: number;
    role?: string;
    battingStyle?: string;
    bowlingStyle?: string;
  };
}

interface AuthContextType {
  user: UserSession | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (phoneOrEmail: string, password?: string) => Promise<{ success: boolean; message?: string; home?: string }>;
  register: (data: { name: string; phone?: string; email?: string; password: string; teamName?: string }) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  /** Re-reads the signed-in user from the API (e.g. after editing the profile). */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const router = useRouter();

  // Load / verify session from localStorage on mount (prevents SSR hydration mismatch)
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('cp_user');

      if (savedToken) {
        setToken(savedToken);
        if (savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            setUser(parsed);
          } catch {}
        }

        // Verify with backend
        fetchApi<{ success: boolean; user: any }>('/auth/me')
          .then((res) => {
            if (res.success && res.user) {
              const u: UserSession = {
                id: res.user._id || res.user.id,
                name: res.user.name,
                email: res.user.email,
                phone: res.user.phone || '',
                role: res.user.role,
                tenantId: res.user.tenantId,
                playerId: res.user.playerId,
                player: res.user.player,
                mustChangePassword: Boolean(res.user.mustChangePassword),
                passwordNotice: res.user.passwordNotice ?? null,
              };
              setUser(u);
              localStorage.setItem('cp_user', JSON.stringify(u));
            }
          })
          .catch(() => {
            // Keep local fallback
          })
          .finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    } catch {
      setIsLoading(false);
    }
  }, []);

  const login = async (phoneOrEmail: string, password?: string) => {
    try {
      const res = await fetchApi<{
        success: boolean;
        token?: string;
        user?: any;
        message?: string;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          phone: phoneOrEmail,
          identifier: phoneOrEmail,
          password: password || undefined,
        }),
      });

      if (res.success && res.token && res.user) {
        const userObj: UserSession = {
          id: res.user.id || res.user._id,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: res.user.role,
          tenantId: res.user.tenantId,
          playerId: res.user.playerId,
          player: res.user.player,
          mustChangePassword: Boolean(res.user.mustChangePassword),
          passwordNotice: res.user.passwordNotice ?? null,
        };

        setToken(res.token);
        setUser(userObj);
        localStorage.setItem('token', res.token);
        localStorage.setItem('cp_user', JSON.stringify(userObj));
        return { success: true, home: homePathFor(userObj) };
      }

      return { success: false, message: res.message || 'Login failed' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Connection error. Please try again.' };
    }
  };

  const registerUser = async (data: { name: string; phone?: string; email?: string; password: string; teamName?: string }) => {
    try {
      const res = await fetchApi<{
        success: boolean;
        token?: string;
        user?: any;
        message?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      if (res.success && res.token && res.user) {
        const userObj: UserSession = {
          id: res.user.id || res.user._id,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: res.user.role,
          tenantId: res.user.tenantId,
          playerId: res.user.playerId,
          player: res.user.player,
          mustChangePassword: Boolean(res.user.mustChangePassword),
          passwordNotice: res.user.passwordNotice ?? null,
        };

        setToken(res.token);
        setUser(userObj);
        localStorage.setItem('token', res.token);
        localStorage.setItem('cp_user', JSON.stringify(userObj));
        return { success: true };
      }

      return { success: false, message: res.message || 'Registration failed' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Connection error. Please try again.' };
    }
  };

  const refreshUser = async () => {
    const res = await fetchApi<{ success: boolean; user: any }>('/auth/me');
    if (res.success && res.user) {
      const u: UserSession = {
        id: res.user._id || res.user.id,
        name: res.user.name,
        email: res.user.email,
        phone: res.user.phone || '',
        role: res.user.role,
        tenantId: res.user.tenantId,
        playerId: res.user.playerId,
        player: res.user.player,
        mustChangePassword: Boolean(res.user.mustChangePassword),
      };
      setUser(u);
      localStorage.setItem('cp_user', JSON.stringify(u));
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('cp_user');
    setToken(null);
    setUser(null);
    router.push('/login');
  };

  // Send signed-out visitors to the login page (the API rejects requests without a token).
  const pathname = usePathname();
  useEffect(() => {
    if (isLoading || token) return;
    if (PUBLIC_PATHS.includes(pathname)) return;
    router.replace('/login');
  }, [isLoading, token, pathname, router]);

  // Player accounts only have their own ledger and Settings. The API enforces this; here we just
  // keep them off pages that would only show "access denied".
  useEffect(() => {
    if (!user || user.role !== 'player') return;
    const ownLedger = user.playerId ? `/players/${user.playerId}` : '/settings';
    const allowed = pathname === ownLedger || pathname === '/settings' || PUBLIC_PATHS.includes(pathname);
    if (!allowed) router.replace(ownLedger);
  }, [user, pathname, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        register: registerUser,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
