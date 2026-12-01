import { AlertCircle, CheckCircle2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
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

const tuitionBadgeMap = {
  PAID: { text: 'Đã đóng đủ', variant: 'default' as const },
  PARTIAL: { text: 'Đóng 1 phần', variant: 'secondary' as const },
  UNPAID: { text: 'Chưa đóng', variant: 'destructive' as const },
};

export function StudentFinanceCard({
  state,
  onPayFullItem,
}: {
  state: SliceResult<TuitionResponse>;
  onPayFullItem: (feeId: string, remainingAmount: number) => Promise<void>;
}) {
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [paySuccess, setPaySuccess] = useState<string | null>(null);

  const handlePay = async (feeId: string, remainingAmount: number) => {
    setPayingId(feeId);
    setPayError(null);
    setPaySuccess(null);
    try {
      await onPayFullItem(feeId, remainingAmount);
      setPaySuccess(`Đã thanh toán thành công khoản ${feeId}.`);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Thanh toán thất bại.');
    } finally {
      setPayingId(null);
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
    <Card className="flex h-full flex-col shadow-xs">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Wallet className="h-4 w-4" />
          </div>
          Khoản học phí &amp; Công nợ
        </CardTitle>
        <CardDescription>Chi tiết học phí và tình trạng công nợ</CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex-1 pt-5">
        {state.loading && (
          <div className="animate-pulse space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="h-16 rounded-xl bg-slate-100" />
              <div className="h-16 rounded-xl bg-slate-100" />
              <div className="h-16 rounded-xl bg-slate-100" />
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100" />
            <div className="h-32 rounded-xl bg-slate-100" />
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive">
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
          <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-slate-500">
            <Wallet className="mb-2 h-8 w-8 text-slate-300" />
            Nhập mã sinh viên ở trên để xem chi tiết các khoản học phí.
          </div>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border bg-slate-50/70 p-3">
                <p className="text-xs text-slate-500">Tổng phải đóng</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {formatVnd(state.data.summary.totalAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3">
                <p className="text-xs text-emerald-700">Đã thanh toán</p>
                <p className="mt-1 text-sm font-bold text-emerald-700">
                  {formatVnd(state.data.summary.paidAmount)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  state.data.summary.remainingDebt > 0
                    ? 'border-rose-200/80 bg-rose-50/60'
                    : 'border-emerald-200/70 bg-emerald-50/60'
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
                  className={`mt-1 text-sm font-bold ${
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
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Tiến độ hoàn thành học phí</span>
                <span className="font-semibold text-slate-700">
                  {paidPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
            </div>

            {payError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{payError}</AlertDescription>
              </Alert>
            )}

            {paySuccess && (
              <Alert className="border-emerald-200 bg-emerald-50 text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <AlertDescription>{paySuccess}</AlertDescription>
              </Alert>
            )}

            {/* Mobile card list */}
            <div className="space-y-3 sm:hidden">
              {state.data.items.map((item) => (
                <div
                  key={item.feeId}
                  className="space-y-2.5 rounded-xl border bg-white p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.semester} · Hạn: {item.dueDate}
                      </p>
                    </div>
                    <Badge
                      variant={tuitionBadgeMap[item.status].variant}
                      className="shrink-0"
                    >
                      {tuitionBadgeMap[item.status].text}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between border-t pt-2.5">
                    <div>
                      <p className="text-xs text-slate-500">Còn nợ</p>
                      <p className="text-sm font-semibold text-slate-900">
                        {formatVnd(item.remainingAmount)}
                      </p>
                    </div>
                    {item.remainingAmount > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={payingId === item.feeId}
                        onClick={() =>
                          void handlePay(item.feeId, item.remainingAmount)
                        }
                      >
                        {payingId === item.feeId ? 'Đang xử lý...' : 'Đóng đủ'}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Hoàn tất
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto rounded-xl border sm:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead>Khoản thu</TableHead>
                    <TableHead className="text-right">Còn nợ</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.data.items.map((item) => (
                    <TableRow key={item.feeId} className="hover:bg-slate-50/50">
                      <TableCell>
                        <div className="font-medium text-slate-900">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.semester} · Hạn: {item.dueDate}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-slate-800">
                        {formatVnd(item.remainingAmount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={tuitionBadgeMap[item.status].variant}>
                          {tuitionBadgeMap[item.status].text}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.remainingAmount > 0 ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={payingId === item.feeId}
                            onClick={() =>
                              void handlePay(item.feeId, item.remainingAmount)
                            }
                          >
                            {payingId === item.feeId
                              ? 'Đang xử lý...'
                              : 'Đóng đủ'}
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Hoàn tất
                          </span>
                        )}
                      </TableCell>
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
