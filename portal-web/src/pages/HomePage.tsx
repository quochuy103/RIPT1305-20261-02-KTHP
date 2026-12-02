import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Pencil, RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLearningCard } from '@/components/StudentLearningCard';
import { StudentLookupForm } from '@/components/StudentLookupForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import {
  updateStudentSchema,
  type UpdateStudentFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';

export function HomePage() {
  const storedId = usePortalStore((s) => s.selectedStudentId);
  const [activeId, setActiveId] = useState(storedId || 'SV001');
  const { academic, learning, finance, isRefreshing, refresh } =
    useStudentPortal(activeId);

  const [editing, setEditing] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [updateErr, setUpdateErr] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateStudentFormValues>({
    resolver: zodResolver(updateStudentSchema),
  });

  useEffect(() => {
    if (academic.data) {
      reset({
        fullName: academic.data.fullName,
        email: academic.data.email,
        major: academic.data.major,
        cohort: academic.data.cohort,
        gpa: academic.data.gpa,
        academicStatus: academic.data.academicStatus,
      });
    }
  }, [academic.data, reset]);

  const handleLookup = (id: string) => {
    setEditing(false);
    setUpdateMsg(null);
    setUpdateErr(null);
    const normalized = id.trim().toUpperCase();
    if (normalized === activeId) {
      void refresh();
    } else {
      setActiveId(normalized);
    }
  };

  const onSubmitUpdate = async (values: UpdateStudentFormValues) => {
    setUpdateMsg(null);
    setUpdateErr(null);
    try {
      await portalApi.updateStudent(activeId, values);
      setUpdateMsg(`Đã cập nhật thông tin đào tạo cho ${activeId}.`);
      setEditing(false);
      await refresh();
    } catch (err) {
      setUpdateErr(
        err instanceof Error ? err.message : 'Cập nhật thất bại.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            Tra cứu &amp; Cập nhật đào tạo
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Tìm kiếm hồ sơ sinh viên, kết quả học tập và tình trạng công nợ
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {academic.data && (
            <Button
              type="button"
              variant={editing ? 'secondary' : 'outline'}
              size="sm"
              className="gap-1.5 rounded-xl bg-white"
              onClick={() => {
                setEditing((v) => !v);
                setUpdateMsg(null);
                setUpdateErr(null);
              }}
            >
              {editing ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Đóng form sửa
                </>
              ) : (
                <>
                  <Pencil className="h-3.5 w-3.5" />
                  Cập nhật đào tạo
                </>
              )}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            className="gap-1.5 rounded-xl bg-white"
            onClick={() => void refresh()}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            Làm mới
          </Button>
        </div>
      </div>

      <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CardContent className="space-y-4 pt-5">
          <StudentLookupForm
            initialStudentId={activeId}
            onSubmitStudentId={handleLookup}
          />

          {updateMsg && (
            <Alert className="rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <AlertDescription>{updateMsg}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {editing && academic.data && (
        <Card className="border-blue-200 bg-blue-50/30 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">
              Cập nhật hồ sơ đào tạo: {academic.data.studentId}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {updateErr && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{updateErr}</AlertDescription>
              </Alert>
            )}
            <form
              onSubmit={handleSubmit(onSubmitUpdate)}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1">
                <Label>Họ và tên</Label>
                <Input {...register('fullName')} />
                {errors.fullName && (
                  <p className="text-xs text-red-600">
                    {errors.fullName.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input {...register('email')} />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Chuyên ngành</Label>
                <Input {...register('major')} />
                {errors.major && (
                  <p className="text-xs text-red-600">{errors.major.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Khóa học</Label>
                <Input {...register('cohort')} />
                {errors.cohort && (
                  <p className="text-xs text-red-600">
                    {errors.cohort.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label>GPA</Label>
                <Input
                  type="number"
                  step="0.01"
                  {...register('gpa', { valueAsNumber: true })}
                />
                {errors.gpa && (
                  <p className="text-xs text-red-600">{errors.gpa.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label>Trạng thái học tập</Label>
                <select
                  {...register('academicStatus')}
                  className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
                >
                  <option value="ACTIVE">Đang theo học (ACTIVE)</option>
                  <option value="RESERVED">Bảo lưu (RESERVED)</option>
                  <option value="GRADUATED">Đã tốt nghiệp (GRADUATED)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <StudentAcademicCard state={academic} />
        <StudentFinanceCard state={finance} allowPayment={false} />
      </div>

      <StudentLearningCard state={learning} />
    </div>
  );
}
