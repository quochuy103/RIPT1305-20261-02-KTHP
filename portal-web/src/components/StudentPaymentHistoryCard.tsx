import { useTranslation } from 'react-i18next';
import { ReceiptText } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

export function StudentPaymentHistoryCard({
  payments,
  loading,
  error,
  onViewInvoice,
}: StudentPaymentHistoryCardProps) {
  const { t } = useTranslation();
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
          <>
            <div className="space-y-2.5 sm:hidden">
              {payments.map((tx) => (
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
                        className="gap-1.5 rounded-xl text-xs"
                        onClick={() => onViewInvoice(tx.transactionId)}
                      >
                        <ReceiptText className="h-3.5 w-3.5" />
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
                    <TableHead>{t('history.transaction')}</TableHead>
                    <TableHead>{t('home.feeItemCol')}</TableHead>
                    <TableHead>{t('history.time')}</TableHead>
                    <TableHead className="text-right">{t('fields.amount')}</TableHead>
                    <TableHead>{t('fields.status')}</TableHead>
                    <TableHead className="text-right">{t('history.invoice')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((tx) => (
                    <TableRow key={tx.transactionId} className="hover:bg-zinc-50/50">
                      <TableCell className="font-mono text-xs text-zinc-700">
                        {formatTxId(tx.transactionId)}
                      </TableCell>
                      <TableCell className="text-xs text-zinc-700">
                        {tx.feeId} · {tx.method}
                      </TableCell>
                      <TableCell className="text-xs text-zinc-500">
                        {new Date(tx.completedAt || tx.createdAt).toLocaleString(
                          'vi-VN',
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-zinc-900">
                        {formatVnd(tx.amount)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txStatusMap[tx.status].className}`}
                        >
                          {t(`status.${tx.status}`)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {tx.status === 'SUCCESS' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="gap-1 rounded-xl text-xs"
                            onClick={() => onViewInvoice(tx.transactionId)}
                          >
                            <ReceiptText className="h-3.5 w-3.5" />
                            {t('history.invoice')}
                          </Button>
                        ) : (
                          <span className="text-xs text-zinc-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
