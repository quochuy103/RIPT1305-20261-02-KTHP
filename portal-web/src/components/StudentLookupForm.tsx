import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebounce } from '@/hooks/useDebounce';
import { portalApi } from '@/lib/api';
import {
  STUDENT_ID_REGEX,
  studentLookupSchema,
  type StudentLookupFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type { Student } from '@/types/portal';

interface StudentLookupFormProps {
  initialStudentId?: string;
  onSubmitStudentId: (studentId: string) => void;
}

export function StudentLookupForm({
  initialStudentId = '',
  onSubmitStudentId,
}: StudentLookupFormProps) {
  const { t } = useTranslation();
  const recentSearches = usePortalStore((s) => s.recentSearches);
  const studentsListCache = usePortalStore((s) => s.studentsListCache);
  const getValidStudentsList = usePortalStore((s) => s.getValidStudentsList);
  const setStudentsListCache = usePortalStore((s) => s.setStudentsListCache);
  const onSubmitRef = useRef(onSubmitStudentId);
  onSubmitRef.current = onSubmitStudentId;

  const normalizedInitial = initialStudentId.trim().toUpperCase();
  const lastSubmittedRef = useRef(normalizedInitial);
  const [allStudents, setAllStudents] = useState<Student[]>(
    () => getValidStudentsList() ?? [],
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    const cached = getValidStudentsList();
    if (cached) {
      setAllStudents(cached);
      return;
    }
    let active = true;
    portalApi
      .getStudents()
      .then((list) => {
        setStudentsListCache(list);
        if (active) setAllStudents(list);
      })
      .catch(() => {
        // Non-staff users or offline: autocomplete silently disabled
      });
    return () => {
      active = false;
    };
  }, [studentsListCache, getValidStudentsList, setStudentsListCache]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<StudentLookupFormValues>({
    resolver: zodResolver(studentLookupSchema),
    defaultValues: { studentId: normalizedInitial },
  });

  const watchedStudentId = watch('studentId');
  const debouncedStudentId = useDebounce(watchedStudentId, 450);

  const suggestions = useMemo(() => {
    const q = (watchedStudentId || '').trim().toLowerCase();
    if (!q || allStudents.length === 0) return [];
    return allStudents
      .filter(
        (s) =>
          s.studentId.toLowerCase().includes(q) ||
          s.fullName.toLowerCase().includes(q) ||
          (s.className || '').toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [watchedStudentId, allStudents]);

  useEffect(() => {
    lastSubmittedRef.current = normalizedInitial;
    setValue('studentId', normalizedInitial, { shouldDirty: false });
  }, [normalizedInitial, setValue]);

  useEffect(() => {
    if (!isDirty) return;
    const normalized = (debouncedStudentId || '').trim().toUpperCase();
    if (
      normalized &&
      normalized !== lastSubmittedRef.current &&
      STUDENT_ID_REGEX.test(normalized)
    ) {
      lastSubmittedRef.current = normalized;
      onSubmitRef.current(normalized);
    }
  }, [debouncedStudentId, isDirty]);

  const onSubmit = (values: StudentLookupFormValues) => {
    lastSubmittedRef.current = values.studentId;
    onSubmitRef.current(values.studentId);
  };

  const handleQuickPick = (id: string) => {
    const normalized = id.trim().toUpperCase();
    lastSubmittedRef.current = normalized;
    setValue('studentId', normalized, {
      shouldValidate: true,
      shouldDirty: false,
    });
    onSubmitRef.current(normalized);
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1.5">
          <Label
            htmlFor="studentId"
            className="text-xs font-medium text-zinc-700"
          >
            {t('lookup.label')}
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              id="studentId"
              autoComplete="off"
              className="rounded-xl pl-9"
              placeholder={t('lookup.placeholder')}
              {...register('studentId', {
                onChange: () => setDropdownOpen(true),
              })}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => {
                setTimeout(() => setDropdownOpen(false), 150);
              }}
            />
            {dropdownOpen && suggestions.length > 0 && (
              <div className="absolute right-0 left-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-lg">
                {suggestions.map((s) => (
                  <button
                    key={s.studentId}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setDropdownOpen(false);
                      handleQuickPick(s.studentId);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-zinc-100"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-indigo-700">
                        {s.studentId}
                      </span>{' '}
                      <span className="font-medium text-zinc-900">
                        · {s.fullName}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-zinc-500">
                      {s.className || s.cohort}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {errors.studentId && (
            <p className="text-xs font-medium text-red-600">
              {errors.studentId.message}
            </p>
          )}
        </div>
        <Button
          type="submit"
          className="w-full gap-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 sm:w-auto"
        >
          <Search className="h-4 w-4" />
          {t('lookup.submit')}
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
        <span>{t('lookup.recent')}</span>
        {recentSearches.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => handleQuickPick(id)}
            className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
              id === normalizedInitial
                ? 'bg-zinc-900 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {id}
          </button>
        ))}
      </div>
    </div>
  );
}
