import {
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InvoiceModal } from '@/components/InvoiceModal';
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
import { usePortalStore } from '@/stores/usePortalStore';
import type {
  PaymentTransaction,
  PaymentTxStatus,
  Student,
} from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const formatTxId = (id: string) =>
  id.length > 20 ? `${id.slice(0, 14)}...` : id;

const txStatusMap: Record<
  PaymentTxStatus,
  { text: string; className: string }
> = {
  SUCCESS: { text: 'Thành công', className: 'bg-emerald-50 text-emerald-700' },
  PENDING: { text: 'Chờ thanh toán', className: 'bg-amber-50 text-amber-700' },
  FAILED: { text: 'Thất bại', className: 'bg-rose-50 text-rose-700' },
  EXPIRED: { text: 'Hết hạn', className: 'bg-zinc-100 text-zinc-600' },
};

const PAGE_SIZE = 8;

interface StudentPaymentGroup {
  studentId: string;
  fullName: string;
  className: string;
  cohort: string;
  transactions: PaymentTransaction[];
  successCount: number;
  expiredOrFailedCount: number;
  totalPaid: number;
}

export function PaymentHistoryPage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedQuery = useDebounce(searchQuery, 200);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [studentsMap, setStudentsMap] = useState<Record<string, Student>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoiceTxId, setInvoiceTxId] = useState<string | null>(null);

  const getValidAllPayments = usePortalStore((s) => s.getValidAllPayments);
  const setAllPaymentsCache = usePortalStore((s) => s.setAllPaymentsCache);
  const invalidateAllPayments = usePortalStore((s) => s.invalidateAllPayments);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const cached = getValidAllPayments();
        if (cached) {
          const map: Record<string, Student> = {};
          for (const sv of cached.students) {
            map[sv.studentId] = sv;
          }
          setStudentsMap(map);
          setPayments(cached.payments);
          setLoading(false);
          setError(null);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        let studentsOk = true;
        const [paymentList, studentList] = await Promise.all([
          portalApi.getPayments(),
          portalApi.getStudents().catch(() => {
            studentsOk = false;
            return [] as Student[];
          }),
        ]);
        const map: Record<string, Student> = {};
        for (const sv of studentList) {
          map[sv.studentId] = sv;
        }
        setStudentsMap(map);
        setPayments(paymentList);
        if (studentsOk) {
          setAllPaymentsCache(paymentList, studentList);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải lịch sử giao dịch.',
        );
      } finally {
        setLoading(false);
      }
    },
    [getValidAllPayments, setAllPaymentsCache],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const groups = useMemo<StudentPaymentGroup[]>(() => {
    const grouped: Record<string, PaymentTransaction[]> = {};
    for (const tx of payments) {
      if (!grouped[tx.studentId]) {
        grouped[tx.studentId] = [];
      }
      grouped[tx.studentId].push(tx);
    }

    const q = debouncedQuery.trim().toLowerCase();

    return Object.entries(grouped)
      .map(([studentId, txs]) => {
        const sv = studentsMap[studentId];
        const sortedTxs = [...txs].sort(
          (a, b) =>
            new Date(b.completedAt || b.createdAt).getTime() -
            new Date(a.completedAt || a.createdAt).getTime(),
        );
        const successTxs = sortedTxs.filter((t) => t.status === 'SUCCESS');
        const expiredOrFailedCount = sortedTxs.filter(
          (t) => t.status === 'EXPIRED' || t.status === 'FAILED',
        ).length;
        return {
          studentId,
          fullName: sv?.fullName || studentId,
          className: sv?.className || '—',
          cohort: sv?.cohort || '—',
          transactions: sortedTxs,
          successCount: successTxs.length,
          expiredOrFailedCount,
          totalPaid: successTxs.reduce((sum, t) => sum + t.amount, 0),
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
  }, [payments, studentsMap, debouncedQuery]);

  const activeGroup = useMemo(() => {
    if (groups.length === 0) return null;
    return (
      groups.find((g) => g.studentId === selectedStudentId) ?? groups[0]
    );
  }, [groups, selectedStudentId]);

  const filteredTransactions = useMemo(() => {
    if (!activeGroup) return [];
    if (statusFilter === 'ALL') return activeGroup.transactions;
    return activeGroup.transactions.filter((t) => t.status === statusFilter);
  }, [activeGroup, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedTransactions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(start, start + PAGE_SIZE);
  }, [filteredTransactions, safePage]);

  const statusTabs = [
    { id: 'ALL', label: t('common.all') },
    { id: 'SUCCESS', label: t('status.SUCCESS') },
    { id: 'PENDING', label: t('status.PENDING') },
    { id: 'EXPIRED', label: t('status.EXPIRED') },
    { id: 'FAILED', label: t('status.FAILED') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('history.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t('history.subtitle')}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => {
            invalidateAllPayments();
            void loadData(true);
          }}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          {t('common.refresh')}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* LEFT MASTER COLUMN: Compact Student List */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="px-4 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold tracking-tight text-zinc-900">
                  {t('finance.studentsPanel', { count: groups.length })}
                </CardTitle>
                <CardDescription className="text-[11px] text-zinc-500">
                  {t('history.selectHint')}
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
                          {group.transactions.length} TX
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-zinc-900">
                        {group.fullName}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500">
                        <span>{group.successCount} {t('status.SUCCESS').toLowerCase()}</span>
                        <span className="font-semibold tabular-nums text-emerald-700">
                          {formatVnd(group.totalPaid)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT DETAIL COLUMN: Selected Student's Transactions Table */}
        <Card className="min-w-0 rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="space-y-3 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                  {activeGroup
                    ? `${activeGroup.studentId} · ${activeGroup.fullName}`
                    : t('history.title')}
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-zinc-500">
                  {activeGroup
                    ? `${t('fields.className')} ${activeGroup.className} · ${t('fields.cohort')} ${activeGroup.cohort}`
                    : t('finance.selectStudentHint')}
                </CardDescription>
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
            </div>

            {activeGroup && (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('finance.globalPaid')}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700">
                    {formatVnd(activeGroup.totalPaid)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('status.SUCCESS')}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-900">
                    {t('history.txCount', { count: activeGroup.successCount })}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2">
                  <p className="text-[11px] text-zinc-500">{t('status.EXPIRED')} / {t('status.FAILED')}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-zinc-600">
                    {t('history.txCount', { count: activeGroup.expiredOrFailedCount })}
                  </p>
                </div>
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-3 pt-0">
            {loading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
              </div>
            ) : !activeGroup || paginatedTransactions.length === 0 ? (
              <p className="py-12 text-center text-sm text-zinc-500">
                {t('history.empty')}
              </p>
            ) : (
              <>
                {/* Mobile cards */}
                <div className="space-y-2.5 md:hidden">
                  {paginatedTransactions.map((tx) => (
                    <div
                      key={tx.transactionId}
                      className="space-y-1.5 rounded-xl border border-zinc-200/70 bg-white p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-zinc-800">
                          {formatTxId(tx.transactionId)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${txStatusMap[tx.status].className}`}
                        >
                          {t(`status.${tx.status}`)}
                        </span>
                      </div>
                      <p className="text-zinc-500">
                        {tx.feeId} · {tx.method} ·{' '}
                        {new Date(tx.completedAt || tx.createdAt).toLocaleString(
                          'vi-VN',
                        )}
                      </p>
                      <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                        <span className="text-sm font-bold tabular-nums text-zinc-900">
                          {formatVnd(tx.amount)}
                        </span>
                        {tx.status === 'SUCCESS' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
                            onClick={() => setInvoiceTxId(tx.transactionId)}
                          >
                            <ReceiptText className="h-3 w-3" />
                            {t('history.invoice')}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop 5-column table */}
                <div className="hidden rounded-xl border border-zinc-200/70 md:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead>{t('history.transaction')}</TableHead>
                        <TableHead>{t('history.time')}</TableHead>
                        <TableHead className="pr-6 text-right">
                          {t('fields.amount')}
                        </TableHead>
                        <TableHead className="text-center">
                          {t('fields.status')}
                        </TableHead>
                        <TableHead className="text-right">{t('history.invoice')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedTransactions.map((tx) => (
                        <TableRow
                          key={tx.transactionId}
                          className="text-xs hover:bg-zinc-50/50"
                        >
                          <TableCell>
                            <div className="font-mono font-medium text-zinc-800">
                              {formatTxId(tx.transactionId)}
                            </div>
                            <div className="mt-0.5 text-[11px] text-zinc-500">
                              {tx.feeId} · {tx.method}
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-zinc-500">
                            {new Date(
                              tx.completedAt || tx.createdAt,
                            ).toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="pr-6 text-right font-semibold whitespace-nowrap tabular-nums text-zinc-900">
                            {formatVnd(tx.amount)}
                          </TableCell>
                          <TableCell className="text-center whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txStatusMap[tx.status].className}`}
                            >
                              {t(`status.${tx.status}`)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            {tx.status === 'SUCCESS' ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 rounded-lg bg-white px-2.5 text-[11px]"
                                onClick={() => setInvoiceTxId(tx.transactionId)}
                              >
                                <ReceiptText className="h-3 w-3" />
                                {t('history.invoice')}
                              </Button>
                            ) : (
                              <span className="pr-3 text-zinc-400">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination bar */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
                    <span>
                      {t('common.pageOf', { page: safePage, total: totalPages })} ({filteredTransactions.length})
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

      <InvoiceModal
        transactionId={invoiceTxId}
        onClose={() => setInvoiceTxId(null)}
      />
    </div>
  );
}
