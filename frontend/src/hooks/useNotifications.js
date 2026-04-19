import { useState, useEffect, useCallback, useRef } from 'react';
import { notificationsApi } from '../services/api';

export function useNotifications(userId) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const intervalRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await notificationsApi.list({ limit: 20 });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    loadNotifications();
    // Poll every 30 seconds for new notifications
    intervalRef.current = setInterval(loadNotifications, 30000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [userId, loadNotifications]);

  const markAllRead = useCallback(async () => {
    try {
      await notificationsApi.markRead({ all: true });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  }, []);

  const markRead = useCallback(async (ids) => {
    try {
      await notificationsApi.markRead({ ids });
      setNotifications(prev => prev.map(n => ids.includes(n.id) ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - ids.length));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    try {
      await notificationsApi.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      setUnreadCount(prev => {
        const wasUnread = notifications.find(n => n.id === id && !n.is_read);
        return wasUnread ? Math.max(0, prev - 1) : prev;
      });
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, [notifications]);

  return {
    notifications,
    unreadCount,
    loadNotifications,
    markAllRead,
    markRead,
    deleteNotification,
  };
}
