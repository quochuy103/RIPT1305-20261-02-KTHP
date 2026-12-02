import { AlertCircle, CheckCircle2, QrCode, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import type { SliceResult, TuitionResponse } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const tuitionPillMap = {
  PAID: {
    text: 'Đã đóng đủ',
    className: 'bg-emerald-50 text-emerald-700',
  },
  PARTIAL: {
    text: 'Đóng 1 phần',
    className: 'bg-amber-50 text-amber-700',
  },
  UNPAID: {
    text: 'Chưa đóng',
    className: 'bg-rose-50 text-rose-700',
  },
};

export function StudentFinanceCard({
  state,
  onStartPayment,
  allowPayment = true,
}: {
  state: SliceResult<TuitionResponse>;
  onStartPayment?: (feeId: string) => Promise<void>;
  allowPayment?: boolean;
}) {
  const [creatingQrId, setCreatingQrId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  const handlePay = async (feeId: string) => {
    if (!onStartPayment) return;
    setCreatingQrId(feeId);
    setPayError(null);
    try {
      await onStartPayment(feeId);
    } catch (err) {
      setPayError(
        err instanceof Error
          ? err.message
          : 'Không thể khởi tạo mã QR thanh toán.',
      );
    } finally {
      setCreatingQrId(null);
    }
  };

  const paidPercent =
    state.data && state.data.summary.totalAmount > 0
      ? Math.round(
          (state.data.summary.paidAmount / state.data.summary.totalAmount) *
            100,
        )
      : 0;

  return (
    <Card className="flex h-full flex-col rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              Khoản học phí &amp; Công nợ
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              Chi tiết các khoản thu và tiến độ thanh toán
            </CardDescription>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-0">
        {state.loading && (
          <div className="animate-pulse space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
              <div className="h-16 rounded-xl bg-zinc-100" />
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-100" />
            <div className="h-32 rounded-xl bg-zinc-100" />
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {state.httpStatus === 503
                ? 'Hệ thống tài chính tạm thời gián đoạn'
                : state.httpStatus === 404
                  ? 'Không tìm thấy thông tin học phí'
                  : 'Không thể tải thông tin học phí'}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-zinc-500">
            <Wallet className="mb-2 h-8 w-8 text-zinc-300" />
            Nhập mã sinh viên để xem chi tiết các khoản học phí.
          </div>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3">
                <p className="text-xs text-zinc-500">Tổng phải đóng</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-zinc-900">
                  {formatVnd(state.data.summary.totalAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3">
                <p className="text-xs text-emerald-700">Đã thanh toán</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700">
                  {formatVnd(state.data.summary.paidAmount)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  state.data.summary.remainingDebt > 0
                    ? 'border-rose-200/80 bg-rose-50/50'
                    : 'border-emerald-200/70 bg-emerald-50/50'
                }`}
              >
                <p
                  className={`text-xs ${
                    state.data.summary.remainingDebt > 0
                      ? 'text-rose-700'
                      : 'text-emerald-700'
                  }`}
                >
                  Còn nợ
                </p>
                <p
                  className={`mt-1 text-sm font-bold tabular-nums ${
                    state.data.summary.remainingDebt > 0
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {formatVnd(state.data.summary.remainingDebt)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Tiến độ hoàn thành</span>
                <span className="font-semibold tabular-nums text-zinc-700">
                  {paidPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
            </div>

            {payError && (
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{payError}</AlertDescription>
              </Alert>
            )}

            {/* Mobile card list */}
            <div className="space-y-3 sm:hidden">
              {state.data.items.map((item) => (
                <div
                  key={item.feeId}
                  className="space-y-2.5 rounded-xl border border-zinc-200/70 bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-zinc-900">{item.title}</p>
                      <p className="text-xs text-zinc-500">
                        {item.semester} · Hạn: {item.dueDate}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                    >
                      {tuitionPillMap[item.status].text}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5">
                    <div>
                      <p className="text-xs text-zinc-500">Còn nợ</p>
                      <p className="text-sm font-semibold tabular-nums text-zinc-900">
                        {formatVnd(item.remainingAmount)}
                      </p>
                    </div>
                    {item.remainingAmount > 0 && allowPayment && onStartPayment ? (
                      <Button
                        type="button"
                        size="sm"
                        className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                        disabled={creatingQrId === item.feeId}
                        onClick={() => void handlePay(item.feeId)}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        {creatingQrId === item.feeId
                          ? 'Đang tạo QR...'
                          : 'Thanh toán'}
                      </Button>
                    ) : item.remainingAmount === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Hoàn tất
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-xl border border-zinc-200/70 sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-zinc-50/70">
                    <TableHead>Khoản thu</TableHead>
                    <TableHead className="text-right">Còn nợ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    {allowPayment && (
                      <TableHead className="text-right">Thao tác</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.data.items.map((item) => (
                    <TableRow key={item.feeId} className="hover:bg-zinc-50/50">
                      <TableCell>
                        <div className="font-medium text-zinc-900">
                          {item.title}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {item.semester} · Hạn: {item.dueDate}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-zinc-800">
                        {formatVnd(item.remainingAmount)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                        >
                          {tuitionPillMap[item.status].text}
                        </span>
                      </TableCell>
                      {allowPayment && (
                        <TableCell className="text-right">
                          {item.remainingAmount > 0 && onStartPayment ? (
                            <Button
                              type="button"
                              size="sm"
                              className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                              disabled={creatingQrId === item.feeId}
                              onClick={() => void handlePay(item.feeId)}
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              {creatingQrId === item.feeId
                                ? 'Đang tạo...'
                                : 'Thanh toán'}
                            </Button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Hoàn tất
                            </span>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
