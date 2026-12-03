import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '@/lib/api';
import type { CreateStudentFormValues } from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type { Student } from '@/types/portal';

export function useStudentsList(majorFilter?: string) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const invalidateStudent = usePortalStore((s) => s.invalidateStudent);
  const getValidStudentsList = usePortalStore((s) => s.getValidStudentsList);
  const setStudentsListCache = usePortalStore((s) => s.setStudentsListCache);
  const invalidateStudentsList = usePortalStore(
    (s) => s.invalidateStudentsList,
  );
  const invalidateFinanceList = usePortalStore(
    (s) => s.invalidateFinanceList,
  );
  const invalidateAllPayments = usePortalStore(
    (s) => s.invalidateAllPayments,
  );

  const loadStudents = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && !majorFilter) {
        const cached = getValidStudentsList();
        if (cached) {
          setStudents(cached);
          setLoading(false);
          setError(null);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        const data = await portalApi.getStudents(majorFilter);
        setStudents(data);
        if (!majorFilter) {
          setStudentsListCache(data);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách sinh viên',
        );
      } finally {
        setLoading(false);
      }
    },
    [majorFilter, getValidStudentsList, setStudentsListCache],
  );

  useEffect(() => {
    void loadStudents(false);
  }, [loadStudents]);

  const createStudent = useCallback(
    async (values: CreateStudentFormValues) => {
      const created = await portalApi.createStudent(values);
      invalidateStudent(created.studentId);
      invalidateStudentsList();
      invalidateFinanceList();
      invalidateAllPayments();
      await loadStudents(true);
      return created;
    },
    [
      invalidateStudent,
      invalidateStudentsList,
      invalidateFinanceList,
      invalidateAllPayments,
      loadStudents,
    ],
  );

  const refresh = useCallback(() => {
    if (!majorFilter) {
      invalidateStudentsList();
    }
    return loadStudents(true);
  }, [majorFilter, invalidateStudentsList, loadStudents]);

  return {
    students,
    loading,
    error,
    refresh,
    createStudent,
  };
}
