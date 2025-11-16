'use client';

import { useState, useEffect, useCallback } from 'react';
import { DatabaseNotification, NotificationStats } from '@/types';

interface UseNotificationsReturn {
  notifications: DatabaseNotification[];
  unreadCount: number;
  stats: NotificationStats | null;
  loading: boolean;
  error: string | null;
  refreshNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissNotification: (notificationId: string) => Promise<void>;
  createNotification: (data: {
    type: string;
    title: string;
    message: string;
    priority?: string;
    metadata?: Record<string, any>;
  }) => Promise<void>;
}

export function useNotifications(userId?: string): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<DatabaseNotification[]>([]);
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      const [notificationsRes, statsRes] = await Promise.all([
        fetch('/api/notifications?limit=20'),
        fetch('/api/notifications/stats')
      ]);

      if (!notificationsRes.ok || !statsRes.ok) {
        throw new Error('Failed to fetch notifications');
      }

      const [notificationsData, statsData] = await Promise.all([
        notificationsRes.json(),
        statsRes.json()
      ]);

      setNotifications(notificationsData.data || []);
      setStats(statsData.data || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications?id=${notificationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: true }),
      });

      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }

      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, isRead: true } : n
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as read');
      console.error('Error marking notification as read:', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);

      if (unreadIds.length === 0) return;

      const response = await fetch('/api/notifications?bulk=true', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notificationIds: unreadIds,
          action: 'mark_read'
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to mark all notifications as read');
      }

      setNotifications(prev =>
        prev.map(n => ({ ...n, isRead: true }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all as read');
      console.error('Error marking all notifications as read:', err);
    }
  }, [notifications]);

  const dismissNotification = useCallback(async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications?id=${notificationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isDismissed: true }),
      });

      if (!response.ok) {
        throw new Error('Failed to dismiss notification');
      }

      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId ? { ...n, isDismissed: true } : n
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dismiss notification');
      console.error('Error dismissing notification:', err);
    }
  }, []);

  const createNotification = useCallback(async (data: {
    type: string;
    title: string;
    message: string;
    priority?: string;
    metadata?: Record<string, any>;
  }) => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create notification');
      }

      const result = await response.json();
      const newNotification = result.data;

      setNotifications(prev => [newNotification, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create notification');
      console.error('Error creating notification:', err);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  // Initial fetch and polling
  useEffect(() => {
    if (userId) {
      fetchNotifications();

      // Poll for new notifications every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);

      // Cleanup on unmount
      return () => clearInterval(interval);
    }
  }, [userId, fetchNotifications]);

  // WebSocket connection for real-time updates (optional enhancement)
  useEffect(() => {
    if (!userId) return;

    // For now, we'll use polling, but here's where WebSocket logic would go
    // const ws = new WebSocket(`ws://localhost:3001/notifications?userId=${userId}`);
    //
    // ws.onmessage = (event) => {
    //   const data = JSON.parse(event.data);
    //   if (data.type === 'new_notification') {
    //     // Handle real-time notification
    //     setNotifications(prev => [data.notification, ...prev]);
    //   }
    // };
    //
    // return () => ws.close();

    return () => {}; // Placeholder for cleanup
  }, [userId]);

  return {
    notifications,
    unreadCount,
    stats,
    loading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    createNotification,
  };
}