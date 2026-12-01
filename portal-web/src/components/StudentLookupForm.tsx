import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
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
          <Label htmlFor="studentId">Mã sinh viên (VD: SV001)</Label>
          <Input
            id="studentId"
            placeholder="Nhập mã sinh viên (ví dụ: SV001)..."
            {...register('studentId')}
          />
          {errors.studentId && (
            <p className="text-sm font-medium text-red-600">
              {errors.studentId.message}
            </p>
          )}
        </div>
        <Button type="submit" className="w-full gap-2 sm:w-auto">
          <Search className="h-4 w-4" />
          Tra cứu
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <span>Tra cứu gần đây:</span>
        {recentSearches.map((id) => (
          <Badge
            key={id}
            variant="secondary"
            className="cursor-pointer hover:bg-slate-200"
            onClick={() => handleQuickPick(id)}
          >
            {id}
          </Badge>
        ))}
      </div>
    </div>
  );
}
