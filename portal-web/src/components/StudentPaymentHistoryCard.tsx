import { ChevronLeft, ChevronRight, ReceiptText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import type { PaymentTransaction, PaymentTxStatus } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const formatTxId = (id: string) =>
  id.length > 20 ? `${id.slice(0, 16)}...` : id;

const txStatusMap: Record<
  PaymentTxStatus,
  { label: string; className: string }
> = {
  SUCCESS: { label: 'Thành công', className: 'bg-emerald-50 text-emerald-700' },
  PENDING: { label: 'Chờ thanh toán', className: 'bg-amber-50 text-amber-700' },
  FAILED: { label: 'Thất bại', className: 'bg-rose-50 text-rose-700' },
  EXPIRED: { label: 'Hết hạn', className: 'bg-zinc-100 text-zinc-600' },
};

interface StudentPaymentHistoryCardProps {
  payments: PaymentTransaction[];
  loading: boolean;
  error: string | null;
  onViewInvoice: (transactionId: string) => void;
}

const PAGE_SIZE = 8;

export function StudentPaymentHistoryCard({
  payments,
  loading,
  error,
  onViewInvoice,
}: StudentPaymentHistoryCardProps) {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'SUCCESS' | 'PENDING' | 'EXPIRED'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const summary = useMemo(() => {
    const successTx = payments.filter((tx) => tx.status === 'SUCCESS');
    return {
      totalPaid: successTx.reduce((sum, tx) => sum + tx.amount, 0),
      successCount: successTx.length,
      otherCount: payments.length - successTx.length,
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((tx) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'EXPIRED') {
          if (tx.status !== 'EXPIRED' && tx.status !== 'FAILED') return false;
        } else if (tx.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        tx.transactionId.toLowerCase().includes(q) ||
        tx.feeId.toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayments.length / PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPayments.slice(start, start + PAGE_SIZE);
  }, [filteredPayments, safePage]);

  return (
    <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              {t('historyCard.title')}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              {t('historyCard.subtitle')}
            </CardDescription>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ReceiptText className="h-4 w-4" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {loading && (
          <div className="animate-pulse space-y-2.5">
            <div className="h-14 rounded-xl bg-zinc-100" />
            <div className="h-14 rounded-xl bg-zinc-100" />
          </div>
        )}

        {!loading && error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </p>
        )}

        {!loading && !error && payments.length === 0 && (
          <p className="py-8 text-center text-sm text-zinc-500">
            {t('historyCard.empty')}
          </p>
        )}

        {!loading && !error && payments.length > 0 && (
          <div className="space-y-4">
            {/* 3 KPI Summary Boxes */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3">
                <p className="text-xs text-emerald-700">
                  {t('finance.globalPaid')}
                </p>
                <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700">
                  {formatVnd(summary.totalPaid)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3">
                <p className="text-xs text-zinc-500">{t('status.SUCCESS')}</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-zinc-900">
                  {t('history.txCount', { count: summary.successCount })}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3">
                <p className="text-xs text-zinc-500">
                  {t('status.EXPIRED')} / {t('status.FAILED')}
                </p>
                <p className="mt-1 text-sm font-bold tabular-nums text-zinc-700">
                  {t('history.txCount', { count: summary.otherCount })}
                </p>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'SUCCESS', 'PENDING', 'EXPIRED'] as const).map(
                  (st) => {
                    const active = statusFilter === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st);
                          setPage(1);
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-zinc-900 text-white'
                            : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                        }`}
                      >
                        {st === 'ALL' ? t('common.all') : t(`status.${st}`)}
                      </button>
                    );
                  },
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t('common.search')}
                  className="h-8 rounded-full pl-8 text-xs"
                />
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <p className="rounded-xl border border-zinc-200/70 py-8 text-center text-sm text-zinc-500">
                {t('history.empty')}
              </p>
            ) : (
              <>
                <div className="space-y-2.5 sm:hidden">
                  {paginatedPayments.map((tx) => (
                    <div
                      key={tx.transactionId}
                      className="space-y-2 rounded-xl border border-zinc-200/70 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-semibold text-zinc-800">
                            {formatTxId(tx.transactionId)}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {tx.feeId} · {tx.method}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txStatusMap[tx.status].className}`}
                        >
                          {t(`status.${tx.status}`)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                        <span className="text-sm font-bold tabular-nums text-zinc-900">
                          {formatVnd(tx.amount)}
                        </span>
                        {tx.status === 'SUCCESS' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1.5 rounded-lg px-2.5 text-[11px]"
                            onClick={() => onViewInvoice(tx.transactionId)}
                          >
                            <ReceiptText className="h-3 w-3" />
                            {t('history.viewInvoice')}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-xl border border-zinc-200/70 sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead className="w-44">
                          {t('history.transaction')}
                        </TableHead>
                        <TableHead className="min-w-[180px]">
                          {t('home.feeItemCol')}
                        </TableHead>
                        <TableHead className="w-40 text-center">
                          {t('history.time')}
                        </TableHead>
                        <TableHead className="w-36 pr-4 text-right">
                          {t('fields.amount')}
                        </TableHead>
                        <TableHead className="w-32 text-center">
                          {t('fields.status')}
                        </TableHead>
                        <TableHead className="w-28 text-center">
                          {t('history.invoice')}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedPayments.map((tx) => (
                        <TableRow
                          key={tx.transactionId}
                          className="text-xs hover:bg-zinc-50/50"
                        >
                          <TableCell className="font-mono font-medium whitespace-nowrap text-zinc-800">
                            {formatTxId(tx.transactionId)}
                          </TableCell>
                          <TableCell className="text-zinc-700">
                            {tx.feeId} · {tx.method}
                          </TableCell>
                          <TableCell className="text-center whitespace-nowrap tabular-nums text-zinc-500">
                            {new Date(
                              tx.completedAt || tx.createdAt,
                            ).toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="pr-4 text-right font-semibold whitespace-nowrap tabular-nums text-zinc-900">
                            {formatVnd(tx.amount)}
                          </TableCell>
                          <TableCell className="text-center whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txStatusMap[tx.status].className}`}
                            >
                              {t(`status.${tx.status}`)}
                            </span>
                          </TableCell>
                          <TableCell className="text-center whitespace-nowrap">
                            {tx.status === 'SUCCESS' ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 rounded-lg bg-white px-2.5 text-[11px]"
                                onClick={() => onViewInvoice(tx.transactionId)}
                              >
                                <ReceiptText className="h-3 w-3" />
                                {t('history.invoice')}
                              </Button>
                            ) : (
                              <span className="text-zinc-400">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
                    <span>
                      {t('common.pageOf', {
                        page: safePage,
                        total: totalPages,
                      })}{' '}
                      ({filteredPayments.length})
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
          </div>
        )}
      </CardContent>
    </Card>
  );
}
