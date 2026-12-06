import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { usePortalStore } from '@/stores/usePortalStore';
import type { AuthUser, LoginResponse } from '@/types/portal';

interface AuthStoreState {
  accessToken: string | null;
  expiresAt: number | null;
  user: AuthUser | null;
  sessionNotice: string | null;
  setSession: (data: LoginResponse) => void;
  logout: (reason?: 'expired' | 'manual') => void;
  clearNotice: () => void;
  isTokenExpired: () => boolean;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      expiresAt: null,
      user: null,
      sessionNotice: null,

      setSession: (data) => {
        usePortalStore.getState().clearAllCache();
        useNotificationStore
          .getState()
          .setUserKey(`${data.user.role}:${data.user.username}`);
        set({
          accessToken: data.accessToken,
          expiresAt: data.expiresAt,
          user: data.user,
          sessionNotice: null,
        });
      },

      logout: (reason = 'manual') => {
        usePortalStore.getState().clearAllCache();
        useNotificationStore.getState().setUserKey(null);
        set({
          accessToken: null,
          expiresAt: null,
          user: null,
          sessionNotice:
            reason === 'expired'
              ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
              : null,
        });
      },

      clearNotice: () => set({ sessionNotice: null }),

      isTokenExpired: () => {
        const { accessToken, expiresAt } = get();
        if (!accessToken || !expiresAt) return true;
        return Date.now() >= expiresAt;
      },
    }),
    {
      name: 'portal-auth-storage',
      partialize: (state) => ({
        accessToken: state.accessToken,
        expiresAt: state.expiresAt,
        user: state.user,
      }),
    },
  ),
);
