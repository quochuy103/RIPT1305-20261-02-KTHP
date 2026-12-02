import { AlertCircle, BookMarked, CheckCircle2, Clock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { LearningRecordsResponse, SliceResult } from '@/types/portal';

const codeBadgePalettes = [
  'bg-indigo-50 text-indigo-700',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-sky-50 text-sky-700',
];

function getSemesterOrder(semester: string): number {
  const match = semester.match(/HK(\d+)\s+(\d{4})/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const term = Number(match[1]);
  const startYear = Number(match[2]);
  return startYear * 10 + term;
}

export function StudentLearningCard({
  state,
}: {
  state: SliceResult<LearningRecordsResponse>;
  columns?: 1 | 2;
}) {
  const { t } = useTranslation();
  const [selectedSemester, setSelectedSemester] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'PASSED' | 'IN_PROGRESS' | 'FAILED'
  >('ALL');

  const semesterGroups = useMemo(() => {
    if (!state.data) return [];
    const map = new Map<string, typeof state.data.courses>();
    for (const c of state.data.courses) {
      const list = map.get(c.semester) ?? [];
      list.push(c);
      map.set(c.semester, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => {
        const diff = getSemesterOrder(a) - getSemesterOrder(b);
        return diff !== 0 ? diff : a.localeCompare(b);
      })
      .map(([semester, courses]) => {
      const totalCredits = courses.reduce((s, c) => s + c.credits, 0);
      const graded = courses.filter(
        (c) => c.status !== 'IN_PROGRESS' && c.score !== null,
      );
      const gradedCredits = graded.reduce((s, c) => s + c.credits, 0);
      const avgScore =
        gradedCredits > 0
          ? Number(
              (
                graded.reduce((s, c) => s + (c.score ?? 0) * c.credits, 0) /
                gradedCredits
              ).toFixed(2),
            )
          : null;
      return { semester, courses, totalCredits, avgScore };
    });
  }, [state.data]);

  const activeSemester =
    selectedSemester !== 'ALL' &&
    semesterGroups.some((g) => g.semester === selectedSemester)
      ? selectedSemester
      : 'ALL';

  const displayedCourses = useMemo(() => {
    if (!state.data) return [];
    return state.data.courses
      .filter((c) => {
        if (activeSemester !== 'ALL' && c.semester !== activeSemester) {
          return false;
        }
        if (statusFilter !== 'ALL' && c.status !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = getSemesterOrder(a.semester) - getSemesterOrder(b.semester);
        return diff !== 0 ? diff : a.courseCode.localeCompare(b.courseCode);
      });
  }, [state.data, activeSemester, statusFilter]);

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

            {semesterGroups.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">
                {t('home.noLearning')}
              </p>
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
                {/* LEFT MASTER: Semesters */}
                <div className="space-y-1.5 rounded-xl border border-zinc-200/70 bg-zinc-50/50 p-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSemester('ALL')}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      activeSemester === 'ALL'
                        ? 'bg-zinc-900 font-semibold text-white'
                        : 'text-zinc-700 hover:bg-white'
                    }`}
                  >
                    <span>{t('common.allSemesters')}</span>
                    <span
                      className={`tabular-nums ${
                        activeSemester === 'ALL'
                          ? 'text-zinc-300'
                          : 'text-zinc-400'
                      }`}
                    >
                      {state.data.courses.length}
                    </span>
                  </button>

                  {semesterGroups.map((g) => {
                    const isActive = activeSemester === g.semester;
                    return (
                      <button
                        key={g.semester}
                        type="button"
                        onClick={() => setSelectedSemester(g.semester)}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          isActive
                            ? 'border-zinc-900 bg-white font-semibold text-zinc-900 shadow-2xs'
                            : 'border-transparent bg-transparent text-zinc-700 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{g.semester}</span>
                          <span className="shrink-0 text-[11px] text-zinc-400">
                            {g.courses.length}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] font-normal text-zinc-500">
                          <span>
                            {t('learningCard.creditsValue', {
                              count: g.totalCredits,
                            })}
                          </span>
                          {g.avgScore !== null && (
                            <span className="font-semibold text-indigo-600">
                              TB: {g.avgScore.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* RIGHT DETAIL: Courses Table */}
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-900">
                      {activeSemester === 'ALL'
                        ? t('common.allSemesters')
                        : activeSemester}{' '}
                      ({displayedCourses.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        ['ALL', 'PASSED', 'IN_PROGRESS', 'FAILED'] as const
                      ).map((st) => {
                        const active = statusFilter === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-zinc-900 text-white'
                                : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                            }`}
                          >
                            {st === 'ALL'
                              ? t('common.all')
                              : t(`courseStatus.${st}`)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {displayedCourses.length === 0 ? (
                    <p className="rounded-xl border border-zinc-200/70 py-8 text-center text-sm text-zinc-500">
                      {t('home.noLearning')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-zinc-200/70">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-zinc-50/70">
                            <TableHead className="w-24">
                              {t('home.courseCode')}
                            </TableHead>
                            <TableHead>{t('home.courseName')}</TableHead>
                            <TableHead className="text-center">
                              {t('home.credits')}
                            </TableHead>
                            {activeSemester === 'ALL' && (
                              <TableHead>{t('fields.semester')}</TableHead>
                            )}
                            <TableHead className="pr-6 text-right">
                              {t('home.score')}
                            </TableHead>
                            <TableHead className="text-center">
                              {t('fields.status')}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {displayedCourses.map((course, idx) => (
                            <TableRow
                              key={course.id}
                              className="text-xs hover:bg-zinc-50/50"
                            >
                              <TableCell>
                                <span
                                  className={`inline-block rounded-md px-2 py-0.5 font-semibold ${
                                    codeBadgePalettes[
                                      idx % codeBadgePalettes.length
                                    ]
                                  }`}
                                >
                                  {course.courseCode}
                                </span>
                              </TableCell>
                              <TableCell className="font-medium text-zinc-900">
                                {course.courseName}
                              </TableCell>
                              <TableCell className="text-center tabular-nums text-zinc-600">
                                {course.credits}
                              </TableCell>
                              {activeSemester === 'ALL' && (
                                <TableCell className="whitespace-nowrap text-zinc-500">
                                  {course.semester}
                                </TableCell>
                              )}
                              <TableCell className="pr-6 text-right font-bold tabular-nums text-zinc-900">
                                {course.score !== null
                                  ? course.score.toFixed(1)
                                  : '—'}
                              </TableCell>
                              <TableCell className="text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                    course.status === 'PASSED'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : course.status === 'FAILED'
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {course.status === 'PASSED' ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : course.status === 'FAILED' ? (
                                    <AlertCircle className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {t(`courseStatus.${course.status}`)}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
