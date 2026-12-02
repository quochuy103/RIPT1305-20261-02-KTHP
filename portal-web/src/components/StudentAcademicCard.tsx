import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Hash,
  Layers,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { SliceResult, Student } from '@/types/portal';

const statusLabelMap = {
  ACTIVE: {
    text: 'Đang theo học',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  RESERVED: {
    text: 'Bảo lưu',
    className: 'bg-amber-50 text-amber-700 border-amber-200/70',
  },
  GRADUATED: {
    text: 'Đã tốt nghiệp',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
  },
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
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              {t('academicCard.title')}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              {t('academicCard.subtitle')}
            </CardDescription>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookOpen className="h-4 w-4" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {state.loading && (
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-zinc-200" />
              <div className="space-y-2">
                <div className="h-4 w-40 rounded bg-zinc-200" />
                <div className="h-3 w-52 rounded bg-zinc-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
            </div>
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {state.httpStatus === 503
                ? t('academicCard.err503')
                : state.httpStatus === 404
                  ? t('academicCard.err404')
                  : t('academicCard.errDefault')}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-zinc-500">
            <GraduationCap className="mb-2 h-8 w-8 text-zinc-300" />
            {t('academicCard.empty')}
          </div>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-bold text-white">
                  {getInitials(state.data.fullName)}
                </div>
                <div>
                  <p className="text-base font-semibold leading-tight text-zinc-900">
                    {state.data.fullName}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {state.data.email}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${statusLabelMap[state.data.academicStatus].className}`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {t(`status.${state.data.academicStatus}`)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <Hash className="h-3.5 w-3.5 text-zinc-400" />
                  {t('fields.studentId')}
                </div>
                <p className="mt-1.5 text-sm font-semibold tabular-nums text-zinc-900">
                  {state.data.studentId}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <BookOpen className="h-3.5 w-3.5 text-zinc-400" />
                  {t('fields.className')}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900">
                  {state.data.className || t('common.unassigned')}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <Layers className="h-3.5 w-3.5 text-zinc-400" />
                  {t('fields.cohort')}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900">
                  {state.data.cohort}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <GraduationCap className="h-3.5 w-3.5 text-zinc-400" />
                  {t('fields.major')}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900">
                  {state.data.major}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200/70 bg-white p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <Award className="h-3.5 w-3.5 text-indigo-500" />
                  {t('fields.gpaCumulative')}
                </div>
                <p className="mt-1.5 text-sm font-bold tabular-nums text-indigo-600">
                  {state.data.gpa.toFixed(2)}{' '}
                  <span className="text-xs font-normal text-zinc-400">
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
