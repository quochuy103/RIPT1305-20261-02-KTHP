import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface PortalNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  createdAt: string;
  read: boolean;
}

interface NotificationStoreState {
  activeUserKey: string | null;
  notificationsByUser: Record<string, PortalNotification[]>;
  notifications: PortalNotification[];
  setUserKey: (userKey: string | null) => void;
  addNotification: (n: Omit<PortalNotification, 'read'>) => void;
  markAllRead: () => void;
  clearAll: () => void;
}

const MAX_NOTIFICATIONS = 50;

export const useNotificationStore = create<NotificationStoreState>()(
  persist(
    (set) => ({
      activeUserKey: null,
      notificationsByUser: {},
      notifications: [],

      setUserKey: (userKey) =>
        set((state) => ({
          activeUserKey: userKey,
          notifications: userKey
            ? (state.notificationsByUser[userKey] ?? [])
            : [],
        })),

      addNotification: (n) =>
        set((state) => {
          if (state.notifications.some((x) => x.id === n.id)) return state;
          const next = [{ ...n, read: false }, ...state.notifications].slice(
            0,
            MAX_NOTIFICATIONS,
          );
          const nextByUser = state.activeUserKey
            ? { ...state.notificationsByUser, [state.activeUserKey]: next }
            : state.notificationsByUser;
          return {
            notifications: next,
            notificationsByUser: nextByUser,
          };
        }),

      markAllRead: () =>
        set((state) => {
          const next = state.notifications.map((n) => ({ ...n, read: true }));
          const nextByUser = state.activeUserKey
            ? { ...state.notificationsByUser, [state.activeUserKey]: next }
            : state.notificationsByUser;
          return {
            notifications: next,
            notificationsByUser: nextByUser,
          };
        }),

      clearAll: () =>
        set((state) => ({
          notifications: [],
          notificationsByUser: state.activeUserKey
            ? { ...state.notificationsByUser, [state.activeUserKey]: [] }
            : state.notificationsByUser,
        })),
    }),
    {
      name: 'portal-notifications-storage',
      partialize: (state) => ({
        activeUserKey: state.activeUserKey,
        notificationsByUser: state.notificationsByUser,
        notifications: state.notifications,
      }),
    },
  ),
);
