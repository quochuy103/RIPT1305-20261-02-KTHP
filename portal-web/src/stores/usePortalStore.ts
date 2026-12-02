import { create } from 'zustand';
import type { ServiceStatus, Student, TuitionResponse } from '@/types/portal';

const CACHE_TTL_MS = 60_000;

export interface CachedPortalEntry {
  student: Student | null;
  tuition: TuitionResponse | null;
  academicError: string | null;
  academicStatus: number | null;
  financeError: string | null;
  financeStatus: number | null;
  cachedAt: number;
}

interface PortalStoreState {
  selectedStudentId: string;
  recentSearches: string[];
  studentCache: Record<string, CachedPortalEntry>;
  servicesHealth: {
    academic: ServiceStatus;
    finance: ServiceStatus;
  };
  setSelectedStudentId: (studentId: string) => void;
  addRecentSearch: (studentId: string) => void;
  getValidCache: (studentId: string) => CachedPortalEntry | null;
  setCacheEntry: (studentId: string, entry: CachedPortalEntry) => void;
  invalidateStudent: (studentId: string) => void;
  clearAllCache: () => void;
  setServicesHealth: (health: {
    academic: ServiceStatus;
    finance: ServiceStatus;
  }) => void;
}

export const usePortalStore = create<PortalStoreState>((set, get) => ({
  selectedStudentId: '',
  recentSearches: ['SV001', 'SV002', 'SV003'],
  studentCache: {},
  servicesHealth: {
    academic: 'UNKNOWN',
    finance: 'UNKNOWN',
  },

  setSelectedStudentId: (studentId) =>
    set({ selectedStudentId: studentId.trim().toUpperCase() }),

  addRecentSearch: (studentId) =>
    set((state) => {
      const normalized = studentId.trim().toUpperCase();
      if (!normalized) return state;
      const filtered = state.recentSearches.filter((id) => id !== normalized);
      return { recentSearches: [normalized, ...filtered].slice(0, 6) };
    }),

  getValidCache: (studentId) => {
    const normalized = studentId.trim().toUpperCase();
    const entry = get().studentCache[normalized];
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
      return null;
    }
    // Không dùng cache nếu một trong hai dịch vụ lần trước bị 503 (tạm gián đoạn)
    if (entry.academicStatus === 503 || entry.financeStatus === 503) {
      return null;
    }
    return entry;
  },

  setCacheEntry: (studentId, entry) =>
    set((state) => ({
      studentCache: {
        ...state.studentCache,
        [studentId.trim().toUpperCase()]: entry,
      },
    })),

  invalidateStudent: (studentId) =>
    set((state) => {
      const normalized = studentId.trim().toUpperCase();
      const next = { ...state.studentCache };
      delete next[normalized];
      return { studentCache: next };
    }),

  clearAllCache: () => set({ studentCache: {}, selectedStudentId: '' }),

  setServicesHealth: (servicesHealth) => set({ servicesHealth }),
}));
