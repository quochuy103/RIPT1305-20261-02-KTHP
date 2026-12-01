import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  STUDENT_ID_REGEX,
  studentLookupSchema,
  type StudentLookupFormValues,
} from '@/lib/schemas';
import { useDebounce } from '@/hooks/useDebounce';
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

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StudentLookupFormValues>({
    resolver: zodResolver(studentLookupSchema),
    defaultValues: { studentId: initialStudentId },
  });

  const watchedStudentId = watch('studentId');
  const debouncedStudentId = useDebounce(watchedStudentId, 450);

  useEffect(() => {
    setValue('studentId', initialStudentId);
  }, [initialStudentId, setValue]);

  useEffect(() => {
    const normalized = (debouncedStudentId || '').trim().toUpperCase();
    if (
      normalized &&
      normalized !== initialStudentId.trim().toUpperCase() &&
      STUDENT_ID_REGEX.test(normalized)
    ) {
      onSubmitStudentId(normalized);
    }
  }, [debouncedStudentId, initialStudentId, onSubmitStudentId]);

  const onSubmit = (values: StudentLookupFormValues) => {
    onSubmitStudentId(values.studentId);
  };

  const handleQuickPick = (id: string) => {
    setValue('studentId', id, { shouldValidate: true });
    onSubmitStudentId(id);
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
            placeholder="Nhập mã sinh viên (SV001 - SV005, hoặc SV999 để test 404)..."
            {...register('studentId')}
          />
          {errors.studentId && (
            <p className="text-sm font-medium text-red-600">
              {errors.studentId.message}
            </p>
          )}
        </div>
        <Button type="submit" className="gap-2 sm:w-auto">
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
        <span className="ml-2 text-slate-400">|</span>
        <Badge
          variant="outline"
          className="cursor-pointer border-amber-300 text-amber-700 hover:bg-amber-50"
          onClick={() => handleQuickPick('SV999')}
        >
          Test 404 (SV999)
        </Badge>
      </div>
    </div>
  );
}
