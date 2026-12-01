import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Hash,
  Layers,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { SliceResult, Student } from '@/types/portal';

const statusLabelMap = {
  ACTIVE: { text: 'Đang theo học', variant: 'default' as const },
  RESERVED: { text: 'Bảo lưu', variant: 'secondary' as const },
  GRADUATED: { text: 'Đã tốt nghiệp', variant: 'outline' as const },
};

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function StudentAcademicCard({
  state,
}: {
  state: SliceResult<Student>;
}) {
  return (
    <Card className="flex h-full flex-col shadow-xs">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BookOpen className="h-4 w-4" />
          </div>
          Hồ sơ sinh viên
        </CardTitle>
        <CardDescription>Thông tin hồ sơ và kết quả học tập</CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex-1 pt-5">
        {state.loading && (
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-slate-200" />
              <div className="space-y-2">
                <div className="h-4 w-40 rounded bg-slate-200" />
                <div className="h-3 w-52 rounded bg-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-lg bg-slate-100" />
              <div className="h-16 rounded-lg bg-slate-100" />
              <div className="h-16 rounded-lg bg-slate-100" />
              <div className="h-16 rounded-lg bg-slate-100" />
            </div>
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {state.httpStatus === 503
                ? 'Hệ thống đào tạo tạm thời gián đoạn'
                : state.httpStatus === 404
                  ? 'Không tìm thấy sinh viên'
                  : 'Không thể tải thông tin sinh viên'}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-slate-500">
            <GraduationCap className="mb-2 h-8 w-8 text-slate-300" />
            Nhập mã sinh viên ở trên để xem thông tin học vụ.
          </div>
        )}

        {!state.loading && state.data && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                  {getInitials(state.data.fullName)}
                </div>
                <div>
                  <p className="text-lg font-semibold leading-tight text-slate-900">
                    {state.data.fullName}
                  </p>
                  <p className="text-sm text-slate-500">{state.data.email}</p>
                </div>
              </div>
              <Badge variant={statusLabelMap[state.data.academicStatus].variant}>
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {statusLabelMap[state.data.academicStatus].text}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Hash className="h-3.5 w-3.5" />
                  Mã sinh viên
                </div>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {state.data.studentId}
                </p>
              </div>

              <div className="rounded-xl border bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Layers className="h-3.5 w-3.5" />
                  Khóa học
                </div>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {state.data.cohort}
                </p>
              </div>

              <div className="rounded-xl border bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Chuyên ngành
                </div>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {state.data.major}
                </p>
              </div>

              <div className="rounded-xl border bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Award className="h-3.5 w-3.5" />
                  GPA tích lũy
                </div>
                <p className="mt-1 text-base font-semibold text-blue-700">
                  {state.data.gpa.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    / 4.00
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
