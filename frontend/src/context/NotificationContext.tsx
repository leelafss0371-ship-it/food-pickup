'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { API_URL, apiFetch, tokenStorage } from '@/lib/api';
import { AppNotification } from '@/types';
import { useAuth } from './AuthContext';

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  activeToast: AppNotification | null;
  dismissToast: () => void;
  markAllRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      const data = await apiFetch<{ notifications: AppNotification[] }>('/api/user/notifications', {
        auth: 'user',
      });
      setNotifications(data.notifications);
    } catch {}
  }, [user]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    if (!user) return;
    const token = tokenStorage.getUserAccess();
    if (!token) return;

    const es = new EventSource(`${API_URL}/api/user/notifications/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener('notification', (ev) => {
      try {
        const notif = JSON.parse((ev as MessageEvent).data) as AppNotification;
        setNotifications((prev) => [notif, ...prev]);
        setActiveToast(notif);

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(notif.title, {
            body: notif.message,
            icon: '/images/india-mart-logo.png',
          });
        }
      } catch {}
    });

    return () => es.close();
  }, [user]);

  const markAllRead = async () => {
    if (!user) return;
    await apiFetch('/api/user/notifications/read-all', { method: 'POST', auth: 'user' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        activeToast,
        dismissToast: () => setActiveToast(null),
        markAllRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
