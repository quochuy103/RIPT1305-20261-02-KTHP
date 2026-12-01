import { AlertCircle, BookOpen, CheckCircle2 } from 'lucide-react';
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

export function StudentAcademicCard({
  state,
}: {
  state: SliceResult<Student>;
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="h-5 w-5 text-blue-600" />
            Hồ sơ sinh viên
          </CardTitle>
          <CardDescription>
            Nguồn: Academic API (:3001) qua BFF (:3000)
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5">
          {state.fromCache && (
            <Badge variant="outline" className="text-xs">
              Từ Cache
            </Badge>
          )}
          {state.httpStatus && (
            <Badge
              variant={state.httpStatus < 300 ? 'default' : 'destructive'}
            >
              HTTP {state.httpStatus}
            </Badge>
          )}
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {state.loading && (
          <div className="space-y-3 py-6 text-sm text-slate-500">
            Đang tải thông tin sinh viên từ Academic API...
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {state.httpStatus === 503
                ? 'Academic API không phản hồi (503)'
                : state.httpStatus === 404
                  ? 'Không tìm thấy sinh viên (404)'
                  : 'Lỗi tra cứu Academic API'}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <p className="py-6 text-sm text-slate-500">
            Nhập mã sinh viên để xem thông tin học vụ.
          </p>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xl font-semibold text-slate-900">
                  {state.data.fullName}
                </p>
                <p className="text-sm text-slate-500">{state.data.email}</p>
              </div>
              <Badge variant={statusLabelMap[state.data.academicStatus].variant}>
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {statusLabelMap[state.data.academicStatus].text}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Mã sinh viên</p>
                <p className="font-semibold">{state.data.studentId}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Khóa học</p>
                <p className="font-semibold">{state.data.cohort}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Chuyên ngành</p>
                <p className="font-semibold">{state.data.major}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">GPA tích lũy</p>
                <p className="font-semibold">{state.data.gpa.toFixed(2)} / 4.00</p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
