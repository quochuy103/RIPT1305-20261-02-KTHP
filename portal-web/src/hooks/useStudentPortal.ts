import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiClientError, portalApi } from '@/lib/api';
import { usePortalStore } from '@/stores/usePortalStore';
import type {
  LearningRecordsResponse,
  SliceResult,
  Student,
  TuitionResponse,
} from '@/types/portal';

const initialSlice = <T>(): SliceResult<T> => ({
  data: null,
  loading: false,
  error: null,
  httpStatus: null,
  fromCache: false,
});

export function useStudentPortal(studentId?: string) {
  const [academic, setAcademic] = useState<SliceResult<Student>>(initialSlice);
  const [learning, setLearning] =
    useState<SliceResult<LearningRecordsResponse>>(initialSlice);
  const [finance, setFinance] = useState<SliceResult<TuitionResponse>>(initialSlice);
  const requestSeqRef = useRef(0);

  const getValidCache = usePortalStore((s) => s.getValidCache);
  const setCacheEntry = usePortalStore((s) => s.setCacheEntry);
  const invalidateStudent = usePortalStore((s) => s.invalidateStudent);
  const addRecentSearch = usePortalStore((s) => s.addRecentSearch);
  const setSelectedStudentId = usePortalStore((s) => s.setSelectedStudentId);

  const fetchAll = useCallback(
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
          // Tải thêm learning records song song
          setLearning((prev) => ({ ...prev, loading: true, error: null }));
          try {
            const learnData = await portalApi.getLearningRecords(normalized);
            if (reqId === requestSeqRef.current) {
              setLearning({
                data: learnData,
                loading: false,
                error: null,
                httpStatus: 200,
                fromCache: false,
              });
            }
          } catch (err) {
            if (reqId === requestSeqRef.current) {
              const status = err instanceof ApiClientError ? err.status : 500;
              setLearning({
                data: null,
                loading: false,
                error:
                  err instanceof Error
                    ? err.message
                    : 'Không thể tải thông tin học tập.',
                httpStatus: status,
                fromCache: false,
              });
            }
          }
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
      setLearning({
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

      const [acadRes, learnRes, finRes] = await Promise.allSettled([
        portalApi.getStudentById(normalized),
        portalApi.getLearningRecords(normalized),
        portalApi.getTuitionsByStudentId(normalized),
      ]);

      if (reqId !== requestSeqRef.current) return;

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

      let nextLearning: LearningRecordsResponse | null = null;
      let learnError: string | null = null;
      let learnStatus: number | null = 200;

      if (learnRes.status === 'fulfilled') {
        nextLearning = learnRes.value;
      } else {
        const err = learnRes.reason;
        learnStatus = err instanceof ApiClientError ? err.status : 500;
        learnError =
          learnStatus === 503
            ? 'Dữ liệu học tập tạm thời không khả dụng.'
            : err instanceof Error
              ? err.message
              : 'Không thể tải thông tin học tập.';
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

      setLearning({
        data: nextLearning,
        loading: false,
        error: learnError,
        httpStatus: learnStatus,
        fromCache: false,
      });

      setFinance({
        data: nextTuition,
        loading: false,
        error: finError,
        httpStatus: finStatus,
        fromCache: false,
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
    [addRecentSearch, getValidCache, setCacheEntry, setSelectedStudentId],
  );

  useEffect(() => {
    if (studentId) {
      void fetchAll(studentId, false);
    }
  }, [studentId, fetchAll]);

  const refresh = useCallback(async () => {
    if (studentId) {
      invalidateStudent(studentId);
      await fetchAll(studentId, true);
    }
  }, [studentId, invalidateStudent, fetchAll]);

  return {
    academic,
    learning,
    finance,
    isRefreshing: academic.loading || learning.loading || finance.loading,
    refresh,
  };
}
