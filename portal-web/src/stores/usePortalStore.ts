import { create } from 'zustand';
import type {
  LearningRecordsResponse,
  PaymentTransaction,
  SemesterItem,
  ServiceStatus,
  Student,
  TuitionItem,
  TuitionResponse,
} from '@/types/portal';

const CACHE_TTL_MS = 60_000;
const FINANCE_LIST_TTL_MS = 30_000;
const PAYMENTS_TTL_MS = 20_000;

export interface CachedPortalEntry {
  student: Student | null;
  learning: LearningRecordsResponse | null;
  tuition: TuitionResponse | null;
  academicError: string | null;
  academicStatus: number | null;
  learningError: string | null;
  learningStatus: number | null;
  financeError: string | null;
  financeStatus: number | null;
  cachedAt: number;
}

export interface CachedStudentsListEntry {
  data: Student[];
  cachedAt: number;
}

export interface CachedFinanceListEntry {
  tuitions: TuitionItem[];
  students: Student[];
  semesters: SemesterItem[];
  cachedAt: number;
}

export interface CachedPaymentsEntry {
  data: PaymentTransaction[];
  cachedAt: number;
}

export interface CachedAllPaymentsEntry {
  payments: PaymentTransaction[];
  students: Student[];
  cachedAt: number;
}

interface PortalStoreState {
  selectedStudentId: string;
  recentSearches: string[];
  studentCache: Record<string, CachedPortalEntry>;
  studentsListCache: CachedStudentsListEntry | null;
  financeListCache: CachedFinanceListEntry | null;
  paymentsCache: Record<string, CachedPaymentsEntry>;
  allPaymentsCache: CachedAllPaymentsEntry | null;
  servicesHealth: {
    academic: ServiceStatus;
    finance: ServiceStatus;
  };
  setSelectedStudentId: (studentId: string) => void;
  addRecentSearch: (studentId: string) => void;
  getValidCache: (studentId: string) => CachedPortalEntry | null;
  setCacheEntry: (studentId: string, entry: CachedPortalEntry) => void;
  invalidateStudent: (studentId: string) => void;
  getValidStudentsList: () => Student[] | null;
  setStudentsListCache: (data: Student[]) => void;
  invalidateStudentsList: () => void;
  getValidFinanceList: () => CachedFinanceListEntry | null;
  setFinanceListCache: (
    tuitions: TuitionItem[],
    students: Student[],
    semesters: SemesterItem[],
  ) => void;
  invalidateFinanceList: () => void;
  getValidPayments: (studentId: string) => PaymentTransaction[] | null;
  setPaymentsCache: (studentId: string, data: PaymentTransaction[]) => void;
  invalidatePayments: (studentId: string) => void;
  getValidAllPayments: () => CachedAllPaymentsEntry | null;
  setAllPaymentsCache: (
    payments: PaymentTransaction[],
    students: Student[],
  ) => void;
  invalidateAllPayments: () => void;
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
  studentsListCache: null,
  financeListCache: null,
  paymentsCache: {},
  allPaymentsCache: null,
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
    if (
      entry.academicStatus === 503 ||
      entry.learningStatus === 503 ||
      entry.financeStatus === 503
    ) {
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

  getValidStudentsList: () => {
    const entry = get().studentsListCache;
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > CACHE_TTL_MS) return null;
    return entry.data;
  },

  setStudentsListCache: (data) =>
    set({ studentsListCache: { data, cachedAt: Date.now() } }),

  invalidateStudentsList: () => set({ studentsListCache: null }),

  getValidFinanceList: () => {
    const entry = get().financeListCache;
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > FINANCE_LIST_TTL_MS) return null;
    return entry;
  },

  setFinanceListCache: (tuitions, students, semesters) =>
    set({
      financeListCache: { tuitions, students, semesters, cachedAt: Date.now() },
    }),

  invalidateFinanceList: () => set({ financeListCache: null }),

  getValidPayments: (studentId) => {
    const normalized = studentId.trim().toUpperCase();
    const entry = get().paymentsCache[normalized];
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > PAYMENTS_TTL_MS) return null;
    return entry.data;
  },

  setPaymentsCache: (studentId, data) =>
    set((state) => ({
      paymentsCache: {
        ...state.paymentsCache,
        [studentId.trim().toUpperCase()]: { data, cachedAt: Date.now() },
      },
    })),

  invalidatePayments: (studentId) =>
    set((state) => {
      const normalized = studentId.trim().toUpperCase();
      const next = { ...state.paymentsCache };
      delete next[normalized];
      return { paymentsCache: next, allPaymentsCache: null };
    }),

  getValidAllPayments: () => {
    const entry = get().allPaymentsCache;
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > PAYMENTS_TTL_MS) return null;
    return entry;
  },

  setAllPaymentsCache: (payments, students) =>
    set({
      allPaymentsCache: { payments, students, cachedAt: Date.now() },
    }),

  invalidateAllPayments: () => set({ allPaymentsCache: null }),

  clearAllCache: () =>
    set({
      studentCache: {},
      studentsListCache: null,
      financeListCache: null,
      paymentsCache: {},
      allPaymentsCache: null,
      selectedStudentId: '',
    }),

  setServicesHealth: (servicesHealth) => set({ servicesHealth }),
}));
