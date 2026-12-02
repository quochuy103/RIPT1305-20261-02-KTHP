import { AlertCircle, BookMarked, CheckCircle2, Clock } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { LearningRecordsResponse, SliceResult } from '@/types/portal';

const codeBadgePalettes = [
  'bg-indigo-50 text-indigo-700',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-sky-50 text-sky-700',
];

export function StudentLearningCard({
  state,
  columns = 2,
}: {
  state: SliceResult<LearningRecordsResponse>;
  columns?: 1 | 2;
}) {
  return (
    <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              Thông tin học tập
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              Tiến độ tín chỉ và kết quả các học phần
            </CardDescription>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookMarked className="h-4 w-4" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {state.loading && (
          <div className="animate-pulse space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
            </div>
            <div className="h-28 rounded-xl bg-zinc-100" />
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Không thể tải dữ liệu học tập</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">Tín chỉ tích lũy</p>
                <p className="mt-1 text-base font-bold tabular-nums text-indigo-600">
                  {state.data.summary.completedCredits} tín chỉ
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">Đang theo học</p>
                <p className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                  {state.data.summary.inProgressCredits} tín chỉ
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">Tổng học phần</p>
                <p className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                  {state.data.summary.totalCourses} môn
                </p>
              </div>
            </div>

            <div
              className={`grid gap-3 ${columns === 2 ? 'md:grid-cols-2' : 'grid-cols-1'}`}
            >
              {state.data.courses.map((course, idx) => (
                <div
                  key={course.id}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200/70 bg-white p-3.5 transition-colors hover:border-zinc-300"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide ${
                        codeBadgePalettes[idx % codeBadgePalettes.length]
                      }`}
                    >
                      {course.courseCode}
                    </span>
                    {course.status === 'PASSED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {course.score?.toFixed(1)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                        <Clock className="h-3 w-3" />
                        Đang học
                      </span>
                    )}
                  </div>

                  <p className="mt-2 font-semibold text-zinc-900">
                    {course.courseName}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {course.credits} tín chỉ · {course.semester}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
