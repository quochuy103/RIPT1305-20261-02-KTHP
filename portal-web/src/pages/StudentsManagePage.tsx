import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { NoticePopup } from '@/components/NoticePopup';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { useDebounce } from '@/hooks/useDebounce';
import { useStudentsList } from '@/hooks/useStudentsList';
import {
  createStudentSchema,
  type CreateStudentFormValues,
  formatStudentPtitEmail,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type { AcademicStatus } from '@/types/portal';

const statusBadgeMap: Record<
  AcademicStatus,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: 'Đang theo học',
    className: 'bg-emerald-50 text-emerald-700',
  },
  RESERVED: {
    label: 'Bảo lưu',
    className: 'bg-amber-50 text-amber-700',
  },
  GRADUATED: {
    label: 'Đã tốt nghiệp',
    className: 'bg-indigo-50 text-indigo-700',
  },
};

const PAGE_SIZE = 10;

export function StudentsManagePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AcademicStatus>('ALL');
  const [majorFilter, setMajorFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [cohortFilter, setCohortFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const { students, loading, error, refresh, createStudent } =
    useStudentsList();
  const setSelectedStudentId = usePortalStore((s) => s.setSelectedStudentId);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<CreateStudentFormValues>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      studentId: '',
      fullName: '',
      email: '',
      major: 'Kỹ thuật phần mềm',
      className: 'D23CQCN01-B',
      cohort: 'K19',
      gpa: 3.5,
    },
  });

  const stats = useMemo(() => {
    return {
      total: students.length,
      active: students.filter((s) => s.academicStatus === 'ACTIVE').length,
      reserved: students.filter((s) => s.academicStatus === 'RESERVED').length,
      graduated: students.filter((s) => s.academicStatus === 'GRADUATED')
        .length,
    };
  }, [students]);

  const majorOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.major).filter(Boolean))).sort(),
    [students],
  );
  const classOptions = useMemo(
    () =>
      Array.from(
        new Set(
          students
            .filter((s) => majorFilter === 'ALL' || s.major === majorFilter)
            .map((s) => s.className || '')
            .filter(Boolean),
        ),
      ).sort(),
    [students, majorFilter],
  );
  const cohortOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.cohort).filter(Boolean))).sort(),
    [students],
  );

  const hasActiveFilters =
    statusFilter !== 'ALL' ||
    majorFilter !== 'ALL' ||
    classFilter !== 'ALL' ||
    cohortFilter !== 'ALL' ||
    searchQuery.trim() !== '';

  const clearAllFilters = () => {
    setStatusFilter('ALL');
    setMajorFilter('ALL');
    setClassFilter('ALL');
    setCohortFilter('ALL');
    setSearchQuery('');
    setPage(1);
  };

  const filteredStudents = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return students.filter((sv) => {
      if (statusFilter !== 'ALL' && sv.academicStatus !== statusFilter) {
        return false;
      }
      if (majorFilter !== 'ALL' && sv.major !== majorFilter) {
        return false;
      }
      if (classFilter !== 'ALL' && (sv.className || '') !== classFilter) {
        return false;
      }
      if (cohortFilter !== 'ALL' && sv.cohort !== cohortFilter) {
        return false;
      }
      if (!q) return true;
      return (
        sv.studentId.toLowerCase().includes(q) ||
        sv.fullName.toLowerCase().includes(q) ||
        sv.email.toLowerCase().includes(q) ||
        sv.major.toLowerCase().includes(q) ||
        (sv.className?.toLowerCase().includes(q) ?? false) ||
        sv.cohort.toLowerCase().includes(q)
      );
    });
  }, [
    students,
    debouncedQuery,
    statusFilter,
    majorFilter,
    classFilter,
    cohortFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedStudents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, safePage]);

  const onSubmit = async (values: CreateStudentFormValues) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      const created = await createStudent(values);
      setSubmitSuccess(
        `Đã thêm sinh viên ${created.studentId} (${created.fullName}) và cấp tài khoản ${created.studentId.toLowerCase()}@ptit.stu.edu.vn.`,
      );
      reset();
      setCreateOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Không thể tạo sinh viên mới.',
      );
    }
  };

  const statusTabs: Array<{ id: 'ALL' | AcademicStatus; label: string }> = [
    { id: 'ALL', label: t('common.all') },
    { id: 'ACTIVE', label: t('status.ACTIVE') },
    { id: 'RESERVED', label: t('status.RESERVED') },
    { id: 'GRADUATED', label: t('status.GRADUATED') },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('students.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {t('students.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
            onClick={() => {
              reset();
              setSubmitError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {t('students.addStudent')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            className="gap-1.5 rounded-xl bg-white"
            onClick={() => void refresh()}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            {t('common.refresh')}
          </Button>
        </div>
      </div>

      <NoticePopup
        message={submitSuccess}
        onClose={() => setSubmitSuccess(null)}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('students.total')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-zinc-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('status.ACTIVE')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('status.RESERVED')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-amber-600">
            {stats.reserved}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('status.GRADUATED')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-indigo-600">
            {stats.graduated}
          </p>
        </div>
      </div>

      {/* Full-width Students Table Card */}
      <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CardHeader className="space-y-3 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                {t('students.recordsTitle', { count: filteredStudents.length })}
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                {t('students.recordsSubtitle')}
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                className="h-9 rounded-xl pr-8 pl-9 text-xs"
                placeholder={t('students.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {statusTabs.map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab.id);
                      setPage(1);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t('fields.major')}
                value={majorFilter}
                onChange={(e) => {
                  setMajorFilter(e.target.value);
                  setClassFilter('ALL');
                  setPage(1);
                }}
                className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none focus:border-indigo-500"
              >
                <option value="ALL">{t('common.allMajors')}</option>
                {majorOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('fields.className')}
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none focus:border-indigo-500"
              >
                <option value="ALL">{t('common.allClasses')}</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('fields.cohort')}
                value={cohortFilter}
                onChange={(e) => {
                  setCohortFilter(e.target.value);
                  setPage(1);
                }}
                className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none focus:border-indigo-500"
              >
                <option value="ALL">{t('common.allCohorts')}</option>
                {cohortOptions.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <X className="h-3 w-3" />
                  {t('common.clearFilters')}
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-0">
          {error && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t('academicCard.errDefault')}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="animate-pulse space-y-2.5">
              <div className="h-14 rounded-xl bg-zinc-100" />
              <div className="h-14 rounded-xl bg-zinc-100" />
              <div className="h-14 rounded-xl bg-zinc-100" />
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {paginatedStudents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500">
                    {t('students.empty')}
                  </p>
                ) : (
                  paginatedStudents.map((sv) => (
                    <div
                      key={sv.studentId}
                      className="space-y-2.5 rounded-xl border border-zinc-200/70 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                              {sv.studentId}
                            </span>
                            {sv.className && (
                              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                                {sv.className}
                              </span>
                            )}
                            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500">
                              {sv.cohort}
                            </span>
                          </div>
                          <p className="mt-1.5 font-semibold text-zinc-900">
                            {sv.fullName}
                          </p>
                          <p className="text-xs text-zinc-500">{sv.email}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusBadgeMap[sv.academicStatus].className}`}
                        >
                          {t(`status.${sv.academicStatus}`)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5">
                        <span className="text-xs text-zinc-600">
                          {sv.major} ·{' '}
                          <strong className="text-zinc-900">
                            GPA {sv.gpa.toFixed(2)}
                          </strong>
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-xl text-xs"
                          onClick={() => {
                            setSelectedStudentId(sv.studentId);
                            navigate('/');
                          }}
                        >
                          {t('common.viewDetails')}
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop full-width table */}
              <div className="hidden rounded-xl border border-zinc-200/70 md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-zinc-50/70">
                      <TableHead className="w-24">{t('fields.studentIdShort')}</TableHead>
                      <TableHead>{t('invoice.student')}</TableHead>
                      <TableHead>{t('fields.className')} · {t('fields.cohort')}</TableHead>
                      <TableHead>{t('fields.major')}</TableHead>
                      <TableHead className="pr-6 text-right">{t('fields.gpa')}</TableHead>
                      <TableHead className="text-center">{t('fields.status')}</TableHead>
                      <TableHead className="w-32 text-center">{t('common.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedStudents.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-sm text-zinc-500"
                        >
                          {t('students.empty')}
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedStudents.map((sv) => (
                        <TableRow
                          key={sv.studentId}
                          className="text-xs hover:bg-zinc-50/50"
                        >
                          <TableCell>
                            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                              {sv.studentId}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm font-medium text-zinc-900">
                              {sv.fullName}
                            </div>
                            <div className="text-xs text-zinc-500">
                              {sv.email}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-800">
                                {sv.className || t('common.unassigned')}
                              </span>
                              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500">
                                {sv.cohort}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-zinc-700">
                            {sv.major}
                          </TableCell>
                          <TableCell className="pr-6 text-right text-sm font-semibold tabular-nums text-zinc-900">
                            {sv.gpa.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusBadgeMap[sv.academicStatus].className}`}
                            >
                              {t(`status.${sv.academicStatus}`)}
                            </span>
                          </TableCell>
                          <TableCell className="w-32 text-center">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-xl bg-white text-xs"
                              onClick={() => {
                                setSelectedStudentId(sv.studentId);
                                navigate('/');
                              }}
                            >
                              {t('common.viewDetails')}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
                  <span>
                    {t('common.pageOf', { page: safePage, total: totalPages })} ({filteredStudents.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 rounded-lg px-2 text-xs"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      {t('common.prev')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 rounded-lg px-2 text-xs"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      {t('common.next')}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Add Student Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <UserPlus className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  {t('students.addStudent')}
                </h2>
                <p className="text-xs text-zinc-500">
                  {t('students.addStudentDesc')}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              {submitError && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="create-studentId"
                    className="text-xs font-medium text-zinc-700"
                  >
                    {t('fields.studentId')}
                  </Label>
                  <Input
                    id="create-studentId"
                    className="rounded-xl"
                    placeholder="SV006"
                    {...register('studentId', {
                      onChange: (e) => {
                        if (!dirtyFields.email) {
                          setValue(
                            'email',
                            formatStudentPtitEmail(
                              getValues('fullName'),
                              e.target.value,
                            ),
                            { shouldValidate: false },
                          );
                        }
                      },
                    })}
                  />
                  {errors.studentId && (
                    <p className="text-xs text-red-600">
                      {errors.studentId.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="create-cohort"
                    className="text-xs font-medium text-zinc-700"
                  >
                    {t('fields.cohort')}
                  </Label>
                  <Input
                    id="create-cohort"
                    className="rounded-xl"
                    {...register('cohort')}
                  />
                  {errors.cohort && (
                    <p className="text-xs text-red-600">
                      {errors.cohort.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="create-fullName"
                  className="text-xs font-medium text-zinc-700"
                >
                  {t('fields.fullName')}
                </Label>
                <Input
                  id="create-fullName"
                  className="rounded-xl"
                  placeholder="Nguyễn Văn B"
                  {...register('fullName', {
                    onChange: (e) => {
                      if (!dirtyFields.email) {
                        setValue(
                          'email',
                          formatStudentPtitEmail(
                            e.target.value,
                            getValues('studentId'),
                          ),
                          { shouldValidate: false },
                        );
                      }
                    },
                  })}
                />
                {errors.fullName && (
                  <p className="text-xs text-red-600">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="create-email"
                  className="text-xs font-medium text-zinc-700"
                >
                  {t('fields.email')}
                </Label>
                <Input
                  id="create-email"
                  className="rounded-xl"
                  placeholder="b.n.v.sv006@ptit.stu.edu.vn"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="create-major"
                  className="text-xs font-medium text-zinc-700"
                >
                  {t('fields.major')}
                </Label>
                <Input
                  id="create-major"
                  className="rounded-xl"
                  {...register('major')}
                />
                {errors.major && (
                  <p className="text-xs text-red-600">{errors.major.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="create-className"
                    className="text-xs font-medium text-zinc-700"
                  >
                    {t('fields.classNameFull')}
                  </Label>
                  <Input
                    id="create-className"
                    className="rounded-xl"
                    placeholder="D23CQCN01-B"
                    {...register('className')}
                  />
                  {errors.className && (
                    <p className="text-xs text-red-600">
                      {errors.className.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="create-gpa"
                    className="text-xs font-medium text-zinc-700"
                  >
                    {t('fields.gpa')}
                  </Label>
                  <Input
                    id="create-gpa"
                    className="rounded-xl tabular-nums"
                    type="number"
                    step="0.01"
                    {...register('gpa', { valueAsNumber: true })}
                  />
                  {errors.gpa && (
                    <p className="text-xs text-red-600">{errors.gpa.message}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => setCreateOpen(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                  disabled={isSubmitting}
                >
                  <Plus className="h-4 w-4" />
                  {isSubmitting ? t('common.saving') : t('students.createBtn')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
