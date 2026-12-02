import { AlertCircle, BookMarked, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  return (
    <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              {t('learningCard.title')}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              {t('learningCard.subtitle')}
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
            <AlertTitle>{t('learningCard.errDefault')}</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">{t('home.completedCredits')}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-indigo-600">
                  {t('learningCard.creditsValue', {
                    count: state.data.summary.completedCredits,
                  })}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">{t('home.inProgressCredits')}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                  {t('learningCard.creditsValue', {
                    count: state.data.summary.inProgressCredits,
                  })}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3.5">
                <p className="text-xs text-zinc-500">{t('learningCard.totalCourses')}</p>
                <p className="mt-1 text-base font-bold tabular-nums text-zinc-900">
                  {t('learningCard.coursesValue', {
                    count: state.data.summary.totalCourses,
                  })}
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
                    ) : course.status === 'FAILED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                        <AlertCircle className="h-3 w-3" />
                        {t('courseStatus.FAILED')}
                        {course.score !== null ? ` (${course.score.toFixed(1)})` : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                        <Clock className="h-3 w-3" />
                        {t('courseStatus.IN_PROGRESS')}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 font-semibold text-zinc-900">
                    {course.courseName}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {t('learningCard.creditsValue', { count: course.credits })} · {course.semester}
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
