import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
  createTuitionSchema,
  type CreateTuitionFormValues,
} from '@/lib/schemas';
import type { PaymentTransaction, TuitionItem } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const txStatusVariant = {
  SUCCESS: 'default' as const,
  PENDING: 'secondary' as const,
  FAILED: 'destructive' as const,
  EXPIRED: 'outline' as const,
};

const tuitionStatusVariant = {
  PAID: 'default' as const,
  PARTIAL: 'secondary' as const,
  UNPAID: 'destructive' as const,
};

export function FinanceManagePage() {
  const [activeTab, setActiveTab] = useState<'tuitions' | 'payments'>(
    'tuitions',
  );
  const [studentFilter, setStudentFilter] = useState('');
  const debouncedStudent = useDebounce(studentFilter, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [tuitions, setTuitions] = useState<TuitionItem[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createMsg, setCreateMsg] = useState<string | null>(null);
  const [createErr, setCreateErr] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'tuitions') {
        const data = await portalApi.getAllTuitions({
          studentId: debouncedStudent,
          status: statusFilter,
        });
        setTuitions(data);
      } else {
        const data = await portalApi.getPayments({
          studentId: debouncedStudent,
          status: statusFilter,
        });
        setPayments(data);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải dữ liệu tài chính.',
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab, debouncedStudent, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const onCreateTuition = async (values: CreateTuitionFormValues) => {
    setCreateMsg(null);
    setCreateErr(null);
    try {
      const created = await portalApi.createTuition(values);
      setCreateMsg(
        `Đã tạo khoản thu ${created.feeId} cho sinh viên ${created.studentId}.`,
      );
      reset({ ...values, title: '' });
      if (activeTab === 'tuitions') {
        void loadData();
      }
    } catch (err) {
      setCreateErr(
        err instanceof Error ? err.message : 'Không thể tạo khoản thu mới.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={activeTab === 'tuitions' ? 'default' : 'outline'}
            className="gap-1.5"
            onClick={() => {
              setStatusFilter('ALL');
              setActiveTab('tuitions');
            }}
          >
            <Wallet className="h-4 w-4" />
            Quản lý khoản thu &amp; Công nợ
          </Button>
          <Button
            type="button"
            variant={activeTab === 'payments' ? 'default' : 'outline'}
            className="gap-1.5"
            onClick={() => {
              setStatusFilter('ALL');
              setActiveTab('payments');
            }}
          >
            <CreditCard className="h-4 w-4" />
            Theo dõi trạng thái thanh toán
          </Button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          className="gap-1.5"
          onClick={() => void loadData()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Làm mới
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle>
              {activeTab === 'tuitions'
                ? 'Danh sách khoản thu & công nợ'
                : 'Lịch sử giao dịch thanh toán'}
            </CardTitle>
            <CardDescription>
              {activeTab === 'tuitions'
                ? 'Theo dõi các khoản học phí của toàn bộ sinh viên'
                : 'Kiểm tra trạng thái giao dịch từ Cổng thanh toán'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                placeholder="Lọc theo mã sinh viên (VD: SV001)..."
                value={studentFilter}
                onChange={(e) => setStudentFilter(e.target.value)}
                className="sm:flex-1"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-white px-3 text-sm"
              >
                <option value="ALL">Tất cả trạng thái</option>
                {activeTab === 'tuitions' ? (
                  <>
                    <option value="UNPAID">Chưa đóng (UNPAID)</option>
                    <option value="PARTIAL">Đóng 1 phần (PARTIAL)</option>
                    <option value="PAID">Đã đóng đủ (PAID)</option>
                  </>
                ) : (
                  <>
                    <option value="SUCCESS">Thành công (SUCCESS)</option>
                    <option value="PENDING">Đang chờ (PENDING)</option>
                    <option value="FAILED">Thất bại (FAILED)</option>
                    <option value="EXPIRED">Hết hạn (EXPIRED)</option>
                  </>
                )}
              </select>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="animate-pulse space-y-2">
                <div className="h-10 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
              </div>
            ) : activeTab === 'tuitions' ? (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Mã SV</TableHead>
                      <TableHead>Khoản thu</TableHead>
                      <TableHead className="text-right">Còn nợ</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tuitions.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="py-8 text-center text-sm text-slate-500"
                        >
                          Không có khoản thu phù hợp.
                        </TableCell>
                      </TableRow>
                    ) : (
                      tuitions.map((item) => (
                        <TableRow key={item.feeId}>
                          <TableCell className="font-semibold">
                            {item.studentId}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{item.title}</div>
                            <div className="text-xs text-slate-500">
                              {item.feeId} · {item.semester} · Hạn:{' '}
                              {item.dueDate}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatVnd(item.remainingAmount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={tuitionStatusVariant[item.status]}>
                              {item.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Mã GD</TableHead>
                      <TableHead>Mã SV</TableHead>
                      <TableHead className="text-right">Số tiền</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Tham chiếu</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-sm text-slate-500"
                        >
                          Chưa có giao dịch phù hợp.
                        </TableCell>
                      </TableRow>
                    ) : (
                      payments.map((tx) => (
                        <TableRow key={tx.transactionId}>
                          <TableCell>
                            <div className="font-mono text-xs font-semibold">
                              {tx.transactionId.slice(0, 14)}...
                            </div>
                            <div className="text-xs text-slate-500">
                              {tx.method} · {tx.feeId}
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">
                            {tx.studentId}
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatVnd(tx.amount)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={txStatusVariant[tx.status]}>
                              {tx.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {tx.gatewayRef || '—'}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="h-5 w-5 text-emerald-600" />
              Tạo khoản thu mới
            </CardTitle>
            <CardDescription>
              Phát hành khoản học phí mới cho sinh viên
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onCreateTuition)}
              className="space-y-3"
            >
              {createErr && (
                <Alert variant="destructive">
                  <AlertDescription>{createErr}</AlertDescription>
                </Alert>
              )}
              {createMsg && (
                <Alert className="border-emerald-200 bg-emerald-50 text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <AlertDescription>{createMsg}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1">
                <Label>Mã sinh viên</Label>
                <Input placeholder="VD: SV001" {...register('studentId')} />
                {errors.studentId && (
                  <p className="text-xs text-red-600">
                    {errors.studentId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label>Học kỳ</Label>
                <Input {...register('semester')} />
                {errors.semester && (
                  <p className="text-xs text-red-600">
                    {errors.semester.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label>Tên khoản thu</Label>
                <Input
                  placeholder="VD: Học phí học kỳ phụ"
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label>Số tiền (VND)</Label>
                <Input
                  type="number"
                  step="1000"
                  {...register('amount', { valueAsNumber: true })}
                />
                {errors.amount && (
                  <p className="text-xs text-red-600">
                    {errors.amount.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label>Hạn đóng</Label>
                <Input placeholder="YYYY-MM-DD" {...register('dueDate')} />
                {errors.dueDate && (
                  <p className="text-xs text-red-600">
                    {errors.dueDate.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Đang tạo...' : 'Tạo khoản thu'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
