'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, refreshUserSession, tokenStorage } from '@/lib/api';

export interface UserProfile {
  id: string;
  phone: string;
  email?: string | null;
  fullName: string;
  dietaryPrefs?: string;
  role: 'user';
}

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'admin';
}

interface AuthContextValue {
  user: UserProfile | null;
  admin: AdminProfile | null;
  loading: boolean;
  setUserSession: (accessToken: string, refreshToken: string, user: UserProfile) => void;
  setAdminSession: (token: string, admin: AdminProfile) => void;
  logoutUser: () => Promise<void>;
  logoutAdmin: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      let token = tokenStorage.getUserAccess();
      if (!token && tokenStorage.getUserRefresh()) {
        token = await refreshUserSession();
      }
      if (!token) {
        setUser(null);
        return;
      }
      const data = await apiFetch<{ user: UserProfile }>('/api/auth/user/me', { auth: 'user' });
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await refreshUser();
      const adminToken = tokenStorage.getAdminToken();
      if (adminToken) {
        try {
          const data = await apiFetch<{ admin: AdminProfile }>('/api/auth/admin/me', { auth: 'admin' });
          setAdmin(data.admin);
        } catch {
          tokenStorage.clearAdminToken();
          setAdmin(null);
        }
      }
      setLoading(false);
    })();
  }, [refreshUser]);

  const setUserSession = (accessToken: string, refreshToken: string, u: UserProfile) => {
    tokenStorage.setUserTokens(accessToken, refreshToken);
    setUser(u);
  };

  const setAdminSession = (token: string, a: AdminProfile) => {
    tokenStorage.setAdminToken(token);
    setAdmin(a);
  };

  const logoutUser = async () => {
    try {
      await apiFetch('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: tokenStorage.getUserRefresh() }),
      });
    } catch {}
    tokenStorage.clearUserTokens();
    setUser(null);
  };

  const logoutAdmin = () => {
    tokenStorage.clearAdminToken();
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, admin, loading, setUserSession, setAdminSession, logoutUser, logoutAdmin, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
