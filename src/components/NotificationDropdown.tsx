import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

interface Notification {
  id: string;
  message: string;
  created_at: string;
}

interface NotificationDropdownProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  unreadCount: number;
  notifications: Notification[];
  onDismiss: (notificationId: string) => void;
}

export function useNotifications(userId: string | undefined) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!supabase || !userId) {
      setLoading(false);
      return;
    }

    try {
      // Fetch all notifications
      const { data: allNotifications, error: nError } = await supabase
        .from('notifications')
        .select('id, message, created_at')
        .order('created_at', { ascending: false });

      if (nError) throw nError;

      // Fetch user's dismissed notifications
      const { data: dismissals, error: dError } = await supabase
        .from('notification_dismissals')
        .select('notification_id')
        .eq('user_id', userId);

      if (dError) throw dError;

      const dismissed = new Set<string>((dismissals || []).map((d: any) => d.notification_id));
      setDismissedIds(dismissed);
      setNotifications(allNotifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const dismiss = useCallback(async (notificationId: string) => {
    if (!supabase || !userId) return;

    try {
      const { error } = await supabase
        .from('notification_dismissals')
        .insert({ user_id: userId, notification_id: notificationId });

      if (error) throw error;

      setDismissedIds(prev => {
        const next = new Set(prev);
        next.add(notificationId);
        return next;
      });
    } catch (err) {
      console.error('Failed to dismiss notification:', err);
    }
  }, [userId]);

  const undismissedNotifications = notifications.filter(n => !dismissedIds.has(n.id));
  const unreadCount = undismissedNotifications.length;

  return { notifications: undismissedNotifications, unreadCount, loading, dismiss, refetch: fetchNotifications };
}

function getTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function NotificationDropdown({ isOpen, onClose, notifications, onDismiss }: NotificationDropdownProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          zIndex: 998, background: 'transparent',
        }}
      />

      {/* Dropdown Card */}
      <div style={{
        position: 'absolute', top: 38, right: 0, width: 300,
        background: 'var(--panel)',
        backdropFilter: 'blur(12px)',
        border: '1px solid var(--border)',
        borderRadius: 16, padding: 0,
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(139, 92, 246, 0.1)',
        display: 'flex', flexDirection: 'column',
        zIndex: 999, color: 'var(--text)',
        overflow: 'hidden',
        animation: 'slideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 14 }}>🔔</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Notifications</span>
            {notifications.length > 0 && (
              <span style={{
                background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                color: '#FFFFFF', fontSize: 10, fontWeight: 700,
                padding: '1px 6px', borderRadius: 10, minWidth: 16, textAlign: 'center',
              }}>
                {notifications.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              fontSize: 14, cursor: 'pointer', padding: 2, lineHeight: 1,
              transition: 'color 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            ✕
          </button>
        </div>

        {/* Notification List */}
        <div style={{
          maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column',
        }}>
          {notifications.length === 0 ? (
            <div style={{
              padding: '32px 18px', textAlign: 'center',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            }}>
              <span style={{ fontSize: 28, opacity: 0.5 }}>🔕</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
                No new notifications
              </span>
            </div>
          ) : (
            notifications.map((n, idx) => (
              <div
                key={n.id}
                style={{
                  padding: '12px 18px', display: 'flex', alignItems: 'flex-start', gap: 10,
                  borderBottom: idx < notifications.length - 1 ? '1px solid var(--border)' : 'none',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--border)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {/* Dot indicator */}
                <div style={{
                  width: 8, height: 8, borderRadius: '50%', flexShrink: 0, marginTop: 4,
                  background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                  boxShadow: '0 0 6px rgba(139, 92, 246, 0.4)',
                }} />

                {/* Message content */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.5, fontWeight: 500 }}>
                    {n.message}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    {getTimeAgo(n.created_at)}
                  </span>
                </div>

                {/* Dismiss button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismiss(n.id);
                  }}
                  title="Dismiss"
                  style={{
                    background: 'none', border: '1px solid var(--border2)',
                    color: 'var(--text-muted)', width: 22, height: 22, borderRadius: 6,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', fontSize: 10, flexShrink: 0, marginTop: 1,
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                    e.currentTarget.style.color = '#F87171';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'none';
                    e.currentTarget.style.borderColor = 'var(--border2)';
                    e.currentTarget.style.color = 'var(--text-muted)';
                  }}
                >
                  ✕
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
