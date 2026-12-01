import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError, portalApi } from '@/lib/api';
import { usePortalStore } from '@/stores/usePortalStore';
import type { SliceResult, Student, TuitionResponse } from '@/types/portal';

const initialSlice = <T>(): SliceResult<T> => ({
  data: null,
  loading: false,
  error: null,
  httpStatus: null,
  fromCache: false,
});

export function useStudentPortal(studentId?: string) {
  const [academic, setAcademic] = useState<SliceResult<Student>>(initialSlice);
  const [finance, setFinance] = useState<SliceResult<TuitionResponse>>(initialSlice);
  const requestSeqRef = useRef(0);

  const getValidCache = usePortalStore((s) => s.getValidCache);
  const setCacheEntry = usePortalStore((s) => s.setCacheEntry);
  const invalidateStudent = usePortalStore((s) => s.invalidateStudent);
  const addRecentSearch = usePortalStore((s) => s.addRecentSearch);
  const setServicesHealth = usePortalStore((s) => s.setServicesHealth);
  const setSelectedStudentId = usePortalStore((s) => s.setSelectedStudentId);

  const fetchBoth = useCallback(
    async (targetId: string, forceRefresh = false) => {
      const normalized = targetId.trim().toUpperCase();
      if (!normalized) return;

      const reqId = ++requestSeqRef.current;

      setSelectedStudentId(normalized);
      addRecentSearch(normalized);

      if (!forceRefresh) {
        const cached = getValidCache(normalized);
        if (cached) {
          setAcademic({
            data: cached.student,
            loading: false,
            error: cached.academicError,
            httpStatus: cached.academicStatus,
            fromCache: true,
          });
          setFinance({
            data: cached.tuition,
            loading: false,
            error: cached.financeError,
            httpStatus: cached.financeStatus,
            fromCache: true,
          });
          return;
        }
      }

      setAcademic({
        data: null,
        loading: true,
        error: null,
        httpStatus: null,
        fromCache: false,
      });
      setFinance({
        data: null,
        loading: true,
        error: null,
        httpStatus: null,
        fromCache: false,
      });

      const [acadRes, finRes] = await Promise.allSettled([
        portalApi.getStudentById(normalized),
        portalApi.getTuitionsByStudentId(normalized),
      ]);

      if (reqId !== requestSeqRef.current) {
        return;
      }

      let nextStudent: Student | null = null;
      let acadError: string | null = null;
      let acadStatus: number | null = 200;

      if (acadRes.status === 'fulfilled') {
        nextStudent = acadRes.value;
      } else {
        const err = acadRes.reason;
        acadStatus = err instanceof ApiClientError ? err.status : 500;
        acadError =
          acadStatus === 503
            ? 'Hệ thống đào tạo tạm thời gián đoạn. Vui lòng thử lại sau.'
            : err instanceof Error
              ? err.message
              : 'Không thể tải thông tin sinh viên.';
      }

      let nextTuition: TuitionResponse | null = null;
      let finError: string | null = null;
      let finStatus: number | null = 200;

      if (finRes.status === 'fulfilled') {
        nextTuition = finRes.value;
      } else {
        const err = finRes.reason;
        finStatus = err instanceof ApiClientError ? err.status : 500;
        finError =
          finStatus === 503
            ? 'Dữ liệu học phí tạm thời không khả dụng. Vui lòng thử lại sau.'
            : err instanceof Error
              ? err.message
              : 'Không thể tải thông tin học phí.';
      }

      setAcademic({
        data: nextStudent,
        loading: false,
        error: acadError,
        httpStatus: acadStatus,
        fromCache: false,
      });

      setFinance({
        data: nextTuition,
        loading: false,
        error: finError,
        httpStatus: finStatus,
        fromCache: false,
      });

      setServicesHealth({
        academic: acadStatus === 503 ? 'DOWN' : 'UP',
        finance: finStatus === 503 ? 'DOWN' : 'UP',
      });

      setCacheEntry(normalized, {
        student: nextStudent,
        tuition: nextTuition,
        academicError: acadError,
        academicStatus: acadStatus,
        financeError: finError,
        financeStatus: finStatus,
        cachedAt: Date.now(),
      });
    },
    [
      addRecentSearch,
      getValidCache,
      setCacheEntry,
      setSelectedStudentId,
      setServicesHealth,
    ],
  );

  useEffect(() => {
    if (studentId) {
      void fetchBoth(studentId, false);
    }
  }, [studentId, fetchBoth]);

  const refresh = useCallback(async () => {
    if (studentId) {
      invalidateStudent(studentId);
      await fetchBoth(studentId, true);
    }
  }, [studentId, invalidateStudent, fetchBoth]);

  const payTuitionItem = useCallback(
    async (feeId: string, amount: number) => {
      if (!studentId) return;
      const normalized = studentId.trim().toUpperCase();
      const updated = await portalApi.payTuition(normalized, feeId, amount);
      invalidateStudent(normalized);
      setFinance({
        data: updated,
        loading: false,
        error: null,
        httpStatus: 200,
        fromCache: false,
      });
      setCacheEntry(normalized, {
        student: academic.data,
        tuition: updated,
        academicError: academic.error,
        academicStatus: academic.httpStatus,
        financeError: null,
        financeStatus: 200,
        cachedAt: Date.now(),
      });
    },
    [studentId, invalidateStudent, setCacheEntry, academic],
  );

  return {
    academic,
    finance,
    isRefreshing: academic.loading || finance.loading,
    refresh,
    payTuitionItem,
  };
}
