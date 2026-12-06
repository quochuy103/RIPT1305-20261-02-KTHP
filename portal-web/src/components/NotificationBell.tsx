import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '@/stores/useAuthStore';
import {
  type PortalNotification,
  useNotificationStore,
} from '@/stores/useNotificationStore';

const FINANCE_WS_URL =
  import.meta.env.VITE_FINANCE_WS_URL || 'http://localhost:3002';

export function useNotificationSocket() {
  const token = useAuthStore((s) => s.accessToken);
  const addNotification = useNotificationStore((s) => s.addNotification);

  useEffect(() => {
    if (!token) return;
    const socket = io(FINANCE_WS_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
    });

    socket.on('auth:who-are-you', () => {
      socket.emit('auth:identify', { token });
    });

    socket.on(
      'portal:notification',
      (payload: Omit<PortalNotification, 'read'>) => {
        if (payload?.id) {
          addNotification(payload);
        }
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [token, addNotification]);
}

export function NotificationBell({
  align = 'left',
}: {
  align?: 'left' | 'right';
}) {
  const notifications = useNotificationStore((s) => s.notifications);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const clearAll = useNotificationStore((s) => s.clearAll);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open && unreadCount > 0) {
            markAllRead();
          }
        }}
        aria-label="Thông báo"
        className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute top-full z-50 mt-2 w-80 rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="mb-2 flex items-center justify-between border-b border-zinc-100 pb-2">
            <span className="text-xs font-semibold text-zinc-900">
              Thông báo
            </span>
            {notifications.length > 0 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                  title="Đánh dấu đã đọc"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600"
                  title="Xóa tất cả"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              Chưa có thông báo mới.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    n.type === 'success'
                      ? 'border-emerald-200/70 bg-emerald-50/40'
                      : n.type === 'warning'
                        ? 'border-amber-200/70 bg-amber-50/40'
                        : 'border-zinc-200/70 bg-zinc-50/60'
                  }`}
                >
                  <p className="font-semibold text-zinc-900">{n.title}</p>
                  <p className="mt-0.5 text-zinc-600">{n.message}</p>
                  <p className="mt-1 text-[10px] text-zinc-400">
                    {new Date(n.createdAt).toLocaleTimeString('vi-VN')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
