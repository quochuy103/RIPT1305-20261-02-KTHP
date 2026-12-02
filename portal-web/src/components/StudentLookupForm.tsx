import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebounce } from '@/hooks/useDebounce';
import {
  STUDENT_ID_REGEX,
  studentLookupSchema,
  type StudentLookupFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';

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
  const onSubmitRef = useRef(onSubmitStudentId);
  onSubmitRef.current = onSubmitStudentId;

  const normalizedInitial = initialStudentId.trim().toUpperCase();
  const lastSubmittedRef = useRef(normalizedInitial);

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
              className="rounded-xl pl-9"
              placeholder={t('lookup.placeholder')}
              {...register('studentId')}
            />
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
