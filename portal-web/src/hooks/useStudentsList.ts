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

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await portalApi.getStudents(majorFilter);
      setStudents(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách sinh viên',
      );
    } finally {
      setLoading(false);
    }
  }, [majorFilter]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const createStudent = useCallback(
    async (values: CreateStudentFormValues) => {
      const created = await portalApi.createStudent(values);
      invalidateStudent(created.studentId);
      await loadStudents();
      return created;
    },
    [invalidateStudent, loadStudents],
  );

  return {
    students,
    loading,
    error,
    refresh: loadStudents,
    createStudent,
  };
}
