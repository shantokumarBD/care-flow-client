'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { apiFetch } from '@/lib/api';
import { formatDhakaDateTime } from '@/lib/time';
import { NotificationItem } from '@/lib/types';

export function NotificationBell({ onNoticeReceived }: { onNoticeReceived?: () => void }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setItems(data.notifications);
    } catch {
      // Keep quiet if unauthenticated or offline
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleLiveNotice = useCallback(() => {
    void loadNotifications();
    onNoticeReceived?.();
  }, [loadNotifications, onNoticeReceived]);

  useSocket({ authenticated: true, onNotification: handleLiveNotice });

  async function markRead(id: string) {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="px-3 py-1.5 rounded border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        Notifications
        {unreadCount > 0 && (
          <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-red-600 text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-30 p-3 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-semibold uppercase text-slate-500">Alerts</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-500 hover:text-slate-800"
            >
              Close
            </button>
          </div>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500 py-3 text-center">No notifications yet.</p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`p-2.5 rounded border text-xs ${
                  item.isRead ? 'bg-white border-slate-100' : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="font-semibold text-slate-800">{item.title}</div>
                <p className="mt-0.5 text-slate-600">{item.message}</p>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{formatDhakaDateTime(item.createdAt)}</span>
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => void markRead(item.id)}
                      className="text-teal-700 font-medium hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}