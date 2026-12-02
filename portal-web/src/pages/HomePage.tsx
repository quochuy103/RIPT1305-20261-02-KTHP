import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  Award,
  BookMarked,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Layers,
  Mail,
  Pencil,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StudentLookupForm } from '@/components/StudentLookupForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import {
  formatStudentPtitEmail,
  updateStudentSchema,
  type UpdateStudentFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type { AcademicStatus, TuitionStatus } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const academicStatusMap: Record<
  AcademicStatus,
  { text: string; className: string }
> = {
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

const tuitionBadgeMap: Record<
  TuitionStatus,
  { text: string; className: string }
> = {
  PAID: { text: 'Đã đóng đủ', className: 'bg-emerald-50 text-emerald-700' },
  PARTIAL: { text: 'Đóng 1 phần', className: 'bg-amber-50 text-amber-700' },
  UNPAID: { text: 'Chưa đóng', className: 'bg-rose-50 text-rose-700' },
};

function getInitials(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] || 'SV').slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function HomePage() {
  const { t } = useTranslation();
  const storedId = usePortalStore((s) => s.selectedStudentId);
  const [activeId, setActiveId] = useState(storedId || 'SV001');
  const [selectedSemester, setSelectedSemester] = useState('ALL');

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
        className: academic.data.className || '',
        cohort: academic.data.cohort,
        gpa: academic.data.gpa,
        academicStatus: academic.data.academicStatus,
      });
    }
  }, [academic.data, reset]);

  const semesters = useMemo(() => {
    if (!finance.data) return [];
    if (finance.data.semesters && finance.data.semesters.length > 0) {
      return finance.data.semesters;
    }
    return Array.from(
      new Set(finance.data.items.map((item) => item.semester).filter(Boolean)),
    ).sort();
  }, [finance.data]);

  const activeSemester =
    selectedSemester !== 'ALL' && semesters.includes(selectedSemester)
      ? selectedSemester
      : 'ALL';

  const displayedItems = useMemo(() => {
    if (!finance.data) return [];
    if (activeSemester === 'ALL') return finance.data.items;
    return finance.data.items.filter((item) => item.semester === activeSemester);
  }, [finance.data, activeSemester]);

  const displayedSummary = useMemo(() => {
    if (!finance.data) {
      return { totalAmount: 0, paidAmount: 0, remainingDebt: 0 };
    }
    if (activeSemester === 'ALL') return finance.data.summary;
    return {
      totalAmount: displayedItems.reduce((s, i) => s + i.amount, 0),
      paidAmount: displayedItems.reduce((s, i) => s + i.paidAmount, 0),
      remainingDebt: displayedItems.reduce((s, i) => s + i.remainingAmount, 0),
    };
  }, [finance.data, activeSemester, displayedItems]);

  const handleLookup = (id: string) => {
    setEditing(false);
    setUpdateMsg(null);
    setUpdateErr(null);
    setSelectedSemester('ALL');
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

  const student = academic.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('home.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t('home.subtitle')}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => void refresh()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          {t('common.refresh')}
        </Button>
      </div>

      {/* Lookup Bar */}
      <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CardContent className="space-y-3 pt-5">
          <StudentLookupForm
            initialStudentId={activeId}
            onSubmitStudentId={handleLookup}
          />
          {updateMsg && (
            <Alert className="flex items-center justify-between rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <AlertDescription>{updateMsg}</AlertDescription>
              </div>
              <button
                type="button"
                onClick={() => setUpdateMsg(null)}
                className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Layout 3: Sticky Profile Sidebar (300px) + Vertical Tables (1fr) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* LEFT STICKY PROFILE SIDEBAR */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:sticky lg:top-6">
          <CardContent className="space-y-4 pt-5">
            {academic.loading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-14 w-14 rounded-full bg-zinc-200" />
                <div className="h-5 w-3/4 rounded bg-zinc-200" />
                <div className="h-4 w-1/2 rounded bg-zinc-100" />
                <div className="h-24 rounded-xl bg-zinc-100" />
              </div>
            ) : academic.error || !student ? (
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {academic.error || t('common.notFound', 'Không tìm thấy sinh viên.')}
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-500 text-base font-bold text-white shadow-xs">
                    {getInitials(student.fullName)}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${academicStatusMap[student.academicStatus].className}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {t(`status.${student.academicStatus}`)}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    {student.studentId} · {student.cohort}
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold tracking-tight text-zinc-900">
                    {student.fullName}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <span className="truncate">{student.email}</span>
                  </p>
                </div>

                {/* Quick Highlight Metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5">
                    <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <Award className="h-3.5 w-3.5 text-indigo-500" />
                      GPA
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums text-indigo-600">
                      {student.gpa.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5">
                    <p className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <Wallet className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.remainingDebt')}
                    </p>
                    <p
                      className={`mt-1 truncate text-sm font-bold tabular-nums ${
                        (finance.data?.summary.remainingDebt ?? 0) > 0
                          ? 'text-rose-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {finance.data
                        ? formatVnd(finance.data.summary.remainingDebt)
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* Profile Metadata */}
                <div className="space-y-2 border-t border-zinc-100 pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <GraduationCap className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.major')}
                    </span>
                    <span className="text-right font-medium text-zinc-900">
                      {student.major}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.className')}
                    </span>
                    <span className="font-medium text-zinc-900">
                      {student.className || t('common.unassigned')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Layers className="h-3.5 w-3.5 text-zinc-400" />
                      {t('fields.portalAccount')}
                    </span>
                    <span className="truncate font-mono text-[11px] text-zinc-700">
                      {student.portalAccount ||
                        formatStudentPtitEmail(student.fullName)}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant={editing ? 'secondary' : 'outline'}
                  size="sm"
                  className="w-full gap-1.5 rounded-xl bg-white"
                  onClick={() => {
                    setEditing((v) => !v);
                    setUpdateMsg(null);
                    setUpdateErr(null);
                  }}
                >
                  {editing ? (
                    <>
                      <X className="h-3.5 w-3.5" />
                      {t('home.closeEdit')}
                    </>
                  ) : (
                    <>
                      <Pencil className="h-3.5 w-3.5" />
                      {t('home.editTraining')}
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* RIGHT SCROLLABLE TABLES */}
        <div className="min-w-0 space-y-5">
          {editing && student && (
            <Card className="rounded-2xl border-indigo-200 bg-indigo-50/30 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {t('home.editTitle', { studentId: student.studentId })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {updateErr && (
                  <Alert variant="destructive" className="mb-4 rounded-xl">
                    <AlertDescription>{updateErr}</AlertDescription>
                  </Alert>
                )}
                <form
                  onSubmit={handleSubmit(onSubmitUpdate)}
                  className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.fullName')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('fullName')}
                    />
                    {errors.fullName && (
                      <p className="text-xs text-red-600">
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.email')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.major')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('major')}
                    />
                    {errors.major && (
                      <p className="text-xs text-red-600">
                        {errors.major.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.className')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      placeholder="D22CQCN01-B"
                      {...register('className')}
                    />
                    {errors.className && (
                      <p className="text-xs text-red-600">
                        {errors.className.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.cohort')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      {...register('cohort')}
                    />
                    {errors.cohort && (
                      <p className="text-xs text-red-600">
                        {errors.cohort.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.gpa')}</Label>
                    <Input
                      className="rounded-xl bg-white"
                      type="number"
                      step="0.01"
                      {...register('gpa', { valueAsNumber: true })}
                    />
                    {errors.gpa && (
                      <p className="text-xs text-red-600">
                        {errors.gpa.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t('fields.academicStatus')}</Label>
                    <select
                      {...register('academicStatus')}
                      className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs"
                    >
                      <option value="ACTIVE">{t('status.ACTIVE')} (ACTIVE)</option>
                      <option value="RESERVED">{t('status.RESERVED')} (RESERVED)</option>
                      <option value="GRADUATED">
                        {t('status.GRADUATED')} (GRADUATED)
                      </option>
                    </select>
                  </div>
                  <div className="flex items-end justify-end gap-2 sm:col-span-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl bg-white"
                      onClick={() => setEditing(false)}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      type="submit"
                      className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? t('common.saving') : t('common.saveChanges')}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* 1. Learning Records Table */}
          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                    {t('home.learningTitle')}
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-500">
                    {t('home.completedCredits')}:{' '}
                    <strong className="text-zinc-800">
                      {learning.data?.summary.completedCredits ?? 0} {t('home.creditsUnit')}
                    </strong>{' '}
                    · {t('home.inProgressCredits')}:{' '}
                    <strong className="text-zinc-800">
                      {learning.data?.summary.inProgressCredits ?? 0} {t('home.creditsUnit')}
                    </strong>
                  </CardDescription>
                </div>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                  {t('home.coursesCount', { count: learning.data?.courses.length ?? 0 })}
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {learning.loading ? (
                <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
              ) : learning.error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{learning.error}</AlertDescription>
                </Alert>
              ) : !learning.data || learning.data.courses.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">
                  {t('home.noLearning')}
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200/70">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead className="w-28">{t('home.courseCode')}</TableHead>
                        <TableHead>{t('home.courseName')}</TableHead>
                        <TableHead className="text-center">{t('home.credits')}</TableHead>
                        <TableHead>{t('fields.semester')}</TableHead>
                        <TableHead className="pr-6 text-right">{t('home.score')}</TableHead>
                        <TableHead className="text-center">
                          {t('fields.status')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {learning.data.courses.map((course) => (
                        <TableRow
                          key={course.id}
                          className="text-xs hover:bg-zinc-50/50"
                        >
                          <TableCell>
                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-700">
                              {course.courseCode}
                            </span>
                          </TableCell>
                          <TableCell className="font-medium text-zinc-900">
                            {course.courseName}
                          </TableCell>
                          <TableCell className="text-center tabular-nums text-zinc-600">
                            {course.credits}
                          </TableCell>
                          <TableCell className="text-zinc-500">
                            {course.semester}
                          </TableCell>
                          <TableCell className="pr-6 text-right font-bold tabular-nums text-zinc-900">
                            {course.score !== null
                              ? course.score.toFixed(1)
                              : '—'}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                course.status === 'PASSED'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {course.status === 'PASSED' ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <Clock className="h-3 w-3" />
                              )}
                              {t(`status.${course.status}`)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. Tuition & Debt Details */}
          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-zinc-500" />
                  <div>
                    <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                      {t('home.tuitionTitle')}
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-500">
                      {t('home.tuitionSubtitle')}
                    </CardDescription>
                  </div>
                </div>

                {semesters.length > 0 && (
                  <select
                    aria-label={t('fields.semester')}
                    value={activeSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    className="h-8 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">
                      {t('common.allSemesters')} ({semesters.length})
                    </option>
                    {semesters.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {finance.data && (
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">{t('fields.totalMustPay')}</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900">
                      {formatVnd(displayedSummary.totalAmount)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">{t('fields.paidAmount')}</p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700">
                      {formatVnd(displayedSummary.paidAmount)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">{t('fields.remainingDebt')}</p>
                    <p
                      className={`mt-0.5 text-sm font-bold tabular-nums ${
                        displayedSummary.remainingDebt > 0
                          ? 'text-rose-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatVnd(displayedSummary.remainingDebt)}
                    </p>
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="pt-0">
              {finance.loading ? (
                <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />
              ) : finance.error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{finance.error}</AlertDescription>
                </Alert>
              ) : displayedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-sm text-zinc-500">
                  <Wallet className="mb-2 h-7 w-7 text-zinc-300" />
                  {t('home.noTuition')}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200/70">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead>{t('home.feeItemCol')}</TableHead>
                        <TableHead>{t('fields.dueDate')}</TableHead>
                        <TableHead className="text-right">{t('fields.totalAmount')}</TableHead>
                        <TableHead className="pr-6 text-right">
                          {t('fields.remainingDebt')}
                        </TableHead>
                        <TableHead className="text-center">
                          {t('fields.status')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedItems.map((item) => (
                        <TableRow
                          key={item.feeId}
                          className="text-xs hover:bg-zinc-50/50"
                        >
                          <TableCell>
                            <div className="font-medium text-zinc-900">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-zinc-500">
                              {item.feeId} · {item.semester}
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-zinc-500">
                            {item.dueDate}
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap tabular-nums text-zinc-600">
                            {formatVnd(item.amount)}
                          </TableCell>
                          <TableCell
                            className={`pr-6 text-right font-semibold whitespace-nowrap tabular-nums ${
                              item.remainingAmount > 0
                                ? 'text-rose-600'
                                : 'text-zinc-900'
                            }`}
                          >
                            {formatVnd(item.remainingAmount)}
                          </TableCell>
                          <TableCell className="text-center whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionBadgeMap[item.status].className}`}
                            >
                              {t(`status.${item.status}`)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
