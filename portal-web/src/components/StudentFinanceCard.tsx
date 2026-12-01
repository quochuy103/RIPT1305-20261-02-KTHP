import { AlertCircle, Wallet } from 'lucide-react';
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

  const handlePay = async (feeId: string, remainingAmount: number) => {
    setPayingId(feeId);
    setPayError(null);
    try {
      await onPayFullItem(feeId, remainingAmount);
    } catch (err) {
      setPayError(
        err instanceof Error ? err.message : 'Thanh toán thất bại.',
      );
    } finally {
      setPayingId(null);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Wallet className="h-5 w-5 text-emerald-600" />
            Khoản học phí &amp; Công nợ
          </CardTitle>
          <CardDescription>
            Nguồn: Finance API (:3002) qua BFF (:3000)
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5">
          {state.fromCache && (
            <Badge variant="outline" className="text-xs">
              Từ Cache
            </Badge>
          )}
          {state.httpStatus && (
            <Badge
              variant={state.httpStatus < 300 ? 'default' : 'destructive'}
            >
              HTTP {state.httpStatus}
            </Badge>
          )}
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {state.loading && (
          <div className="space-y-3 py-6 text-sm text-slate-500">
            Đang tải dữ liệu học phí từ Finance API...
          </div>
        )}

        {!state.loading && state.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {state.httpStatus === 503
                ? 'Finance API không phản hồi (503)'
                : state.httpStatus === 404
                  ? 'Không tìm thấy dữ liệu học phí (404)'
                  : 'Lỗi tra cứu Finance API'}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <p className="py-6 text-sm text-slate-500">
            Nhập mã sinh viên để xem chi tiết các khoản học phí.
          </p>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Tổng phải đóng</p>
                <p className="font-semibold">
                  {formatVnd(state.data.summary.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Đã đóng</p>
                <p className="font-semibold text-emerald-700">
                  {formatVnd(state.data.summary.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Còn nợ</p>
                <p className="font-semibold text-rose-600">
                  {formatVnd(state.data.summary.remainingDebt)}
                </p>
              </div>
            </div>

            {payError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{payError}</AlertDescription>
              </Alert>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khoản thu</TableHead>
                  <TableHead className="text-right">Còn nợ</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {state.data.items.map((item) => (
                  <TableRow key={item.feeId}>
                    <TableCell>
                      <div className="font-medium">{item.title}</div>
                      <div className="text-xs text-slate-500">
                        {item.feeId} · {item.semester} · Hạn: {item.dueDate}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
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
                        <span className="text-xs text-slate-400">Hoàn tất</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
