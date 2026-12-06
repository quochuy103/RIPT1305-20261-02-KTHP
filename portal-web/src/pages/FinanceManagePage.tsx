import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  RefreshCw,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { NoticePopup } from '@/components/NoticePopup';
import { downloadCsv } from '@/lib/csv';
import { compareSemester } from '@/lib/semester';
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
import { useDebounce } from '@/hooks/useDebounce';
import { portalApi } from '@/lib/api';
import {
  createSemesterSchema,
  createTuitionSchema,
  type CreateSemesterFormValues,
  type CreateTuitionFormValues,
} from '@/lib/schemas';
import { usePortalStore } from '@/stores/usePortalStore';
import type {
  SemesterItem,
  Student,
  TuitionItem,
  TuitionStatus,
} from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const tuitionPillMap: Record<
  TuitionStatus,
  { label: string; className: string }
> = {
  PAID: { label: 'Đã đóng đủ', className: 'bg-emerald-50 text-emerald-700' },
  PARTIAL: { label: 'Đóng 1 phần', className: 'bg-amber-50 text-amber-700' },
  UNPAID: { label: 'Chưa đóng', className: 'bg-rose-50 text-rose-700' },
};

const PAGE_SIZE = 8;

interface StudentTuitionGroup {
  studentId: string;
  fullName: string;
  className: string;
  cohort: string;
  items: TuitionItem[];
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
}

export function FinanceManagePage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [semesterFilter, setSemesterFilter] = useState<string>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const [tuitions, setTuitions] = useState<TuitionItem[]>([]);
  const [semesters, setSemesters] = useState<SemesterItem[]>([]);
  const [studentsMap, setStudentsMap] = useState<Record<string, Student>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createMsg, setCreateMsg] = useState<string | null>(null);
  const [createErr, setCreateErr] = useState<string | null>(null);

  const [semesterOpen, setSemesterOpen] = useState(false);
  const [semesterErr, setSemesterErr] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateTuitionFormValues>({
    resolver: zodResolver(createTuitionSchema),
    defaultValues: {
      studentId: '',
      semester: 'HK1 2025-2026',
      title: '',
      amount: 1500000,
      dueDate: '2026-03-30',
    },
  });

  const {
    register: registerSem,
    handleSubmit: handleSubmitSem,
    reset: resetSem,
    formState: { errors: semErrors, isSubmitting: semSubmitting },
  } = useForm<CreateSemesterFormValues>({
    resolver: zodResolver(createSemesterSchema),
    defaultValues: {
      name: '',
      academicYear: '2025-2026',
    },
  });

  const getValidFinanceList = usePortalStore((s) => s.getValidFinanceList);
  const setFinanceListCache = usePortalStore((s) => s.setFinanceListCache);
  const invalidateFinanceList = usePortalStore((s) => s.invalidateFinanceList);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const cached = getValidFinanceList();
        if (cached) {
          const map: Record<string, Student> = {};
          for (const sv of cached.students) {
            map[sv.studentId] = sv;
          }
          setStudentsMap(map);
          setTuitions(cached.tuitions);
          setSemesters(cached.semesters);
          setLoading(false);
          setError(null);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        let studentsOk = true;
        let semestersOk = true;
        const [tuitionList, studentList, semesterList] = await Promise.all([
          portalApi.getAllTuitions(),
          portalApi.getStudents().catch(() => {
            studentsOk = false;
            return [] as Student[];
          }),
          portalApi.getSemesters().catch(() => {
            semestersOk = false;
            return [] as SemesterItem[];
          }),
        ]);
        const map: Record<string, Student> = {};
        for (const sv of studentList) {
          map[sv.studentId] = sv;
        }
        setStudentsMap(map);
        setTuitions(tuitionList);
        setSemesters(semesterList);
        if (studentsOk && semestersOk) {
          setFinanceListCache(tuitionList, studentList, semesterList);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách khoản thu.',
        );
      } finally {
        setLoading(false);
      }
    },
    [getValidFinanceList, setFinanceListCache],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const globalSummary = useMemo(() => {
    const totalAmount = tuitions.reduce((s, t) => s + t.amount, 0);
    const paidAmount = tuitions.reduce((s, t) => s + t.paidAmount, 0);
    const remainingDebt = tuitions.reduce((s, t) => s + t.remainingAmount, 0);
    return { totalAmount, paidAmount, remainingDebt };
  }, [tuitions]);

  const groups = useMemo<StudentTuitionGroup[]>(() => {
    const grouped: Record<string, TuitionItem[]> = {};
    for (const item of tuitions) {
      if (!grouped[item.studentId]) {
        grouped[item.studentId] = [];
      }
      grouped[item.studentId].push(item);
    }

    const q = debouncedQuery.trim().toLowerCase();

    return Object.entries(grouped)
      .map(([studentId, items]) => {
        const sv = studentsMap[studentId];
        return {
          studentId,
          fullName: sv?.fullName || studentId,
          className: sv?.className || '—',
          cohort: sv?.cohort || '—',
          items,
          totalAmount: items.reduce((s, i) => s + i.amount, 0),
          paidAmount: items.reduce((s, i) => s + i.paidAmount, 0),
          remainingDebt: items.reduce((s, i) => s + i.remainingAmount, 0),
        };
      })
      .filter((g) => {
        if (!q) return true;
        return (
          g.studentId.toLowerCase().includes(q) ||
          g.fullName.toLowerCase().includes(q) ||
          g.className.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.studentId.localeCompare(b.studentId));
  }, [tuitions, studentsMap, debouncedQuery]);

  const activeGroup = useMemo(() => {
    if (groups.length === 0) return null;
    return (
      groups.find((g) => g.studentId === selectedStudentId) ?? groups[0]
    );
  }, [groups, selectedStudentId]);

  const activeSemesters = useMemo(() => {
    if (!activeGroup) return [];
    return Array.from(
      new Set(activeGroup.items.map((i) => i.semester).filter(Boolean)),
    ).sort(compareSemester);
  }, [activeGroup]);

  const effectiveSemester =
    semesterFilter !== 'ALL' && activeSemesters.includes(semesterFilter)
      ? semesterFilter
      : 'ALL';

  const filteredItems = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (
        effectiveSemester !== 'ALL' &&
        item.semester !== effectiveSemester
      ) {
        return false;
      }
      return true;
    });
  }, [activeGroup, statusFilter, effectiveSemester]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, safePage]);

  const onCreateTuition = async (values: CreateTuitionFormValues) => {
    setCreateMsg(null);
    setCreateErr(null);
    try {
      const created = await portalApi.createTuition(values);
      usePortalStore.getState().invalidateStudent(created.studentId);
      invalidateFinanceList();
      setCreateMsg(
        `Đã tạo khoản thu ${created.feeId} cho sinh viên ${created.studentId}.`,
      );
      setSelectedStudentId(created.studentId);
      setPage(1);
      reset({ ...values, title: '' });
      setCreateOpen(false);
      void loadData(true);
    } catch (err) {
      setCreateErr(
        err instanceof Error ? err.message : 'Không thể tạo khoản thu mới.',
      );
    }
  };

  const onCreateSemester = async (values: CreateSemesterFormValues) => {
    setSemesterErr(null);
    try {
      const created = await portalApi.createSemester(values);
      invalidateFinanceList();
      setSemesters((prev) => [created, ...prev]);
      setValue('semester', created.name, { shouldValidate: true });
      setCreateMsg(`Đã thêm học kỳ "${created.name}".`);
      resetSem({ name: '', academicYear: values.academicYear });
      setSemesterOpen(false);
    } catch (err) {
      setSemesterErr(
        err instanceof Error ? err.message : 'Không thể thêm học kỳ mới.',
      );
    }
  };

  const statusTabs = [
    { id: 'ALL', label: t('common.all') },
    { id: 'UNPAID', label: t('status.UNPAID') },
    { id: 'PAID', label: t('status.PAID') },
  ];

  const handleExportDebtReport = () => {
    const rows = groups.flatMap((g) =>
      g.items
        .filter((item) => {
          if (statusFilter !== 'ALL' && item.status !== statusFilter) {
            return false;
          }
          if (
            effectiveSemester !== 'ALL' &&
            item.semester !== effectiveSemester
          ) {
            return false;
          }
          return true;
        })
        .map((item) => [
          g.studentId,
          g.fullName,
          g.className,
          g.cohort,
          item.feeId,
          item.semester,
          item.title,
          item.amount,
          item.paidAmount,
          Math.max(0, item.amount - item.paidAmount),
          item.status,
          item.dueDate,
        ]),
    );
    downloadCsv(
      `bao-cao-cong-no-hoc-phi-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Mã SV',
        'Họ và tên',
        'Lớp',
        'Khóa',
        'Mã khoản thu',
        'Học kỳ',
        'Tên khoản thu',
        'Tổng tiền',
        'Đã đóng',
        'Còn nợ',
        'Trạng thái',
        'Hạn đóng',
      ],
      rows,
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('finance.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t('finance.subtitle')}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || groups.length === 0}
            className="gap-1.5 rounded-xl bg-white"
            onClick={handleExportDebtReport}
          >
            <Download className="h-3.5 w-3.5" />
            Xuất báo cáo CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-xl bg-white"
            onClick={() => {
              resetSem();
              setSemesterErr(null);
              setSemesterOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {t('finance.addSemester')}
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
            onClick={() => {
              setCreateErr(null);
              const defaultSem =
                semesters[0]?.name || 'HK1 2025-2026';
              reset({
                studentId: activeGroup?.studentId || '',
                semester: defaultSem,
                title: '',
                amount: 1500000,
                dueDate: '2026-03-30',
              });
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {t('finance.createTuition')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            className="gap-1.5 rounded-xl bg-white"
            onClick={() => {
              invalidateFinanceList();
              void loadData(true);
            }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            {t('common.refresh')}
          </Button>
        </div>
      </div>

      <NoticePopup message={createMsg} onClose={() => setCreateMsg(null)} />

      {/* Global KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('finance.globalTotal')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-zinc-900">
            {formatVnd(globalSummary.totalAmount)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('finance.globalPaid')}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
            {formatVnd(globalSummary.paidAmount)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <p className="text-xs text-zinc-500">{t('finance.globalDebt')}</p>
          <p
            className={`mt-1 text-xl font-bold tabular-nums ${
              globalSummary.remainingDebt > 0
                ? 'text-rose-600'
                : 'text-emerald-700'
            }`}
          >
            {formatVnd(globalSummary.remainingDebt)}
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-xl">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Master-Detail 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* LEFT MASTER COLUMN */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="px-4 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold tracking-tight text-zinc-900">
                  {t('finance.studentsPanel', { count: groups.length })}
                </CardTitle>
                <CardDescription className="text-[11px] text-zinc-500">
                  {t('finance.selectStudentHint')}
                </CardDescription>
              </div>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
                <Users className="h-3.5 w-3.5" />
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-2.5 px-4 pt-0">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={t('students.searchPlaceholder')}
                className="h-8 rounded-xl pl-8 text-xs"
              />
            </div>

            {loading ? (
              <div className="animate-pulse space-y-2">
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
              </div>
            ) : groups.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                {t('students.empty')}
              </p>
            ) : (
              <div className="max-h-[540px] space-y-2 overflow-y-auto pr-0.5">
                {groups.map((group) => {
                  const isActive = activeGroup?.studentId === group.studentId;
                  return (
                    <button
                      key={group.studentId}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(group.studentId);
                        setPage(1);
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                        isActive
                          ? 'border-zinc-900 bg-zinc-50 shadow-2xs'
                          : 'border-zinc-200/70 bg-white hover:bg-zinc-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1">
                          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            {group.studentId}
                          </span>
                          <span className="truncate rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600">
                            {group.className}
                          </span>
                        </div>
                        <span className="shrink-0 text-[10px] font-medium text-zinc-500">
                          {t('finance.itemsCount', { count: group.items.length })}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-zinc-900">
                        {group.fullName}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="text-zinc-500">
                          {group.items.filter((i) => i.status === 'PAID').length}/
                          {group.items.length} {t('status.PAID').toLowerCase()}
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            group.remainingDebt > 0
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {group.remainingDebt > 0
                            ? `${t('fields.remainingDebt')}: ${formatVnd(group.remainingDebt)}`
                            : t('status.PAID')}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT DETAIL COLUMN */}
        <Card className="min-w-0 rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="space-y-3 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                  {activeGroup
                    ? `${activeGroup.studentId} · ${activeGroup.fullName}`
                    : t('financeCard.title')}
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-zinc-500">
                  {activeGroup
                    ? `${t('fields.className')} ${activeGroup.className} · ${t('fields.cohort')} ${activeGroup.cohort}`
                    : t('finance.selectStudentHint')}
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeSemesters.length > 0 && (
                  <select
                    aria-label={t('fields.semester')}
                    value={effectiveSemester}
                    onChange={(e) => {
                      setSemesterFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-8 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 outline-none focus:border-indigo-500"
                  >
                    <option value="ALL">{t('common.allSemesters')}</option>
                    {activeSemesters.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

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

            {activeGroup && (() => {
              const scopedItems =
                effectiveSemester === 'ALL'
                  ? activeGroup.items
                  : activeGroup.items.filter(
                      (i) => i.semester === effectiveSemester,
                    );
              const scopedTotal = scopedItems.reduce((s, i) => s + i.amount, 0);
              const scopedPaid = scopedItems.reduce(
                (s, i) => s + i.paidAmount,
                0,
              );
              const scopedRemaining = Math.max(0, scopedTotal - scopedPaid);
              return (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('fields.totalMustPay')}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900">
                    {formatVnd(scopedTotal)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('fields.paidAmount')}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700">
                    {formatVnd(scopedPaid)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('fields.remainingDebt')}</p>
                  <p
                    className={`mt-0.5 text-sm font-bold tabular-nums ${
                      scopedRemaining > 0
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {formatVnd(scopedRemaining)}
                  </p>
                </div>
              </div>
              );
            })()}
          </CardHeader>

          <CardContent className="space-y-3 pt-0">
            {loading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
              </div>
            ) : !activeGroup || paginatedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-sm text-zinc-500">
                <Wallet className="mb-2 h-8 w-8 text-zinc-300" />
                {t('finance.empty')}
              </div>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="space-y-2.5 md:hidden">
                  {paginatedItems.map((item) => (
                    <div
                      key={item.feeId}
                      className="space-y-1.5 rounded-xl border border-zinc-200/70 bg-white p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {item.feeId} · {item.semester} · {t('financeCard.duePrefix')}: {item.dueDate}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${tuitionPillMap[item.status].className}`}
                        >
                          {t(`status.${item.status}`)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                        <span className="text-zinc-500">
                          {t('financeCard.totalPrefix')}: {formatVnd(item.amount)}
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            item.remainingAmount > 0
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {t('fields.remainingDebt')}: {formatVnd(item.remainingAmount)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop 5-column table */}
                <div className="hidden rounded-xl border border-zinc-200/70 md:block">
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
                      {paginatedItems.map((item) => (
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
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                            >
                              {t(`status.${item.status}`)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
                    <span>
                      {t('common.pageOf', { page: safePage, total: totalPages })} ({filteredItems.length})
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
      </div>

      {/* Create Tuition Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Plus className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  {t('finance.createTuition')}
                </h2>
                <p className="text-xs text-zinc-500">
                  {t('finance.createTuitionDesc')}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSubmit(onCreateTuition)}
              className="space-y-3.5"
            >
              {createErr && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{createErr}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  {t('fields.studentId')}
                </Label>
                <Input
                  className="rounded-xl"
                  placeholder="SV001"
                  {...register('studentId')}
                />
                {errors.studentId && (
                  <p className="text-xs text-red-600">
                    {errors.studentId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-zinc-700">
                    {t('fields.semester')}
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setSemesterErr(null);
                      setSemesterOpen(true);
                    }}
                    className="text-[11px] font-medium text-indigo-600 hover:underline"
                  >
                    + {t('finance.addSemester')}
                  </button>
                </div>
                <select
                  className="h-9 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-indigo-500"
                  {...register('semester')}
                >
                  {semesters.length === 0 ? (
                    <option value="HK1 2025-2026">HK1 2025-2026</option>
                  ) : (
                    semesters.map((sem) => (
                      <option key={sem.id} value={sem.name}>
                        {sem.name}
                      </option>
                    ))
                  )}
                </select>
                {errors.semester && (
                  <p className="text-xs text-red-600">
                    {errors.semester.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  {t('fields.feeTitle')}
                </Label>
                <Input
                  className="rounded-xl"
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-zinc-700">
                    {t('fields.amount')} (VND)
                  </Label>
                  <Input
                    type="number"
                    className="rounded-xl tabular-nums"
                    {...register('amount', { valueAsNumber: true })}
                  />
                  {errors.amount && (
                    <p className="text-xs text-red-600">
                      {errors.amount.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium text-zinc-700">
                    {t('fields.dueDate')}
                  </Label>
                  <Input
                    type="date"
                    className="rounded-xl tabular-nums"
                    {...register('dueDate')}
                  />
                  {errors.dueDate && (
                    <p className="text-xs text-red-600">
                      {errors.dueDate.message}
                    </p>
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
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? t('common.saving') : t('finance.createTuition')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Semester Modal */}
      {semesterOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setSemesterOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4">
              <h2 className="text-base font-semibold text-zinc-900">
                {t('finance.addSemesterTitle')}
              </h2>
              <p className="text-xs text-zinc-500">
                {t('finance.addSemesterDesc')}
              </p>
            </div>

            <form
              onSubmit={handleSubmitSem(onCreateSemester)}
              className="space-y-3.5"
            >
              {semesterErr && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{semesterErr}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  {t('fields.semester')}
                </Label>
                <Input
                  className="rounded-xl"
                  placeholder="HK3 2025-2026"
                  {...registerSem('name')}
                />
                {semErrors.name && (
                  <p className="text-xs text-red-600">
                    {semErrors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  {t('fields.academicYear')}
                </Label>
                <Input
                  className="rounded-xl"
                  placeholder="2025-2026"
                  {...registerSem('academicYear')}
                />
                {semErrors.academicYear && (
                  <p className="text-xs text-red-600">
                    {semErrors.academicYear.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  onClick={() => setSemesterOpen(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                  disabled={semSubmitting}
                >
                  {semSubmitting ? t('common.saving') : t('finance.addSemester')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
