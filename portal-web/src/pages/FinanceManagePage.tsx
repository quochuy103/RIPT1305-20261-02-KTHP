import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { usePortalStore } from '@/stores/usePortalStore';
import {
  createTuitionSchema,
  type CreateTuitionFormValues,
} from '@/lib/schemas';
import type { PaymentTransaction, TuitionItem } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const txPillMap = {
  SUCCESS: {
    label: 'Thành công',
    className: 'bg-emerald-50 text-emerald-700',
  },
  PENDING: {
    label: 'Đang chờ',
    className: 'bg-amber-50 text-amber-700',
  },
  FAILED: {
    label: 'Thất bại',
    className: 'bg-rose-50 text-rose-700',
  },
  EXPIRED: {
    label: 'Hết hạn',
    className: 'bg-zinc-100 text-zinc-600',
  },
};

const tuitionPillMap = {
  PAID: {
    label: 'Đã đóng đủ',
    className: 'bg-emerald-50 text-emerald-700',
  },
  PARTIAL: {
    label: 'Đóng 1 phần',
    className: 'bg-amber-50 text-amber-700',
  },
  UNPAID: {
    label: 'Chưa đóng',
    className: 'bg-rose-50 text-rose-700',
  },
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

  useEffect(() => {
    if (!createMsg) return;
    const timer = setTimeout(() => setCreateMsg(null), 5000);
    return () => clearTimeout(timer);
  }, [createMsg]);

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
      usePortalStore.getState().invalidateStudent(created.studentId);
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              Học phí &amp; Giao dịch
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Quản lý các khoản thu, công nợ và theo dõi trạng thái thanh toán
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setActiveTab('tuitions');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'tuitions'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Khoản thu &amp; Công nợ
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setActiveTab('payments');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'payments'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              Trạng thái thanh toán
            </button>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={() => void loadData()}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Làm mới
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              {activeTab === 'tuitions'
                ? 'Danh sách khoản thu & công nợ'
                : 'Lịch sử giao dịch thanh toán'}
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500">
              {activeTab === 'tuitions'
                ? 'Theo dõi tình trạng đóng học phí của toàn bộ sinh viên'
                : 'Kiểm tra giao dịch thanh toán từ Cổng thanh toán trực tuyến'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-0">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  placeholder="Lọc theo mã sinh viên (VD: SV001)..."
                  value={studentFilter}
                  onChange={(e) => setStudentFilter(e.target.value)}
                  className="rounded-xl pr-9 pl-9"
                />
                {studentFilter && (
                  <button
                    type="button"
                    onClick={() => setStudentFilter('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
                    title="Xóa bộ lọc"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-700 outline-none focus:border-zinc-400"
              >
                <option value="ALL">Tất cả trạng thái</option>
                {activeTab === 'tuitions' ? (
                  <>
                    <option value="UNPAID">Chưa đóng</option>
                    <option value="PARTIAL">Đóng 1 phần</option>
                    <option value="PAID">Đã đóng đủ</option>
                  </>
                ) : (
                  <>
                    <option value="SUCCESS">Thành công</option>
                    <option value="PENDING">Đang chờ</option>
                    <option value="FAILED">Thất bại</option>
                    <option value="EXPIRED">Hết hạn</option>
                  </>
                )}
              </select>
            </div>

            {error && (
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-10 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
                <div className="h-14 rounded-xl bg-zinc-100" />
              </div>
            ) : activeTab === 'tuitions' ? (
              <>
                {/* Mobile tuition cards */}
                <div className="space-y-3 sm:hidden">
                  {tuitions.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                      Không có khoản thu phù hợp.
                    </p>
                  ) : (
                    tuitions.map((item) => (
                      <div
                        key={item.feeId}
                        className="space-y-2 rounded-xl border border-zinc-200/70 bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                              {item.studentId}
                            </span>
                            <p className="mt-1 font-medium text-zinc-900">
                              {item.title}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {item.semester} · Hạn: {item.dueDate}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                          >
                            {tuitionPillMap[item.status].label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-sm">
                          <span className="text-xs text-zinc-500">Còn nợ</span>
                          <span className="font-semibold tabular-nums text-zinc-900">
                            {formatVnd(item.remainingAmount)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop tuition table */}
                <div className="hidden overflow-x-auto rounded-xl border border-zinc-200/70 sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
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
                            className="py-8 text-center text-sm text-zinc-500"
                          >
                            Không có khoản thu phù hợp.
                          </TableCell>
                        </TableRow>
                      ) : (
                        tuitions.map((item) => (
                          <TableRow key={item.feeId} className="hover:bg-zinc-50/50">
                            <TableCell>
                              <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                                {item.studentId}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="font-medium text-zinc-900">
                                {item.title}
                              </div>
                              <div className="text-xs text-zinc-500">
                                {item.feeId} · {item.semester} · Hạn:{' '}
                                {item.dueDate}
                              </div>
                            </TableCell>
                            <TableCell className="text-right font-semibold tabular-nums text-zinc-900">
                              {formatVnd(item.remainingAmount)}
                            </TableCell>
                            <TableCell>
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                              >
                                {tuitionPillMap[item.status].label}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : (
              <>
                {/* Mobile payment cards */}
                <div className="space-y-3 sm:hidden">
                  {payments.length === 0 ? (
                    <p className="py-8 text-center text-sm text-zinc-500">
                      Chưa có giao dịch phù hợp.
                    </p>
                  ) : (
                    payments.map((tx) => (
                      <div
                        key={tx.transactionId}
                        className="space-y-2 rounded-xl border border-zinc-200/70 bg-white p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                              {tx.studentId}
                            </span>
                            <p className="mt-1 font-mono text-xs font-semibold text-zinc-800">
                              {tx.transactionId.slice(0, 16)}...
                            </p>
                            <p className="text-xs text-zinc-500">
                              {tx.method} · {tx.feeId}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txPillMap[tx.status].className}`}
                          >
                            {txPillMap[tx.status].label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-sm">
                          <span className="text-xs text-zinc-500">
                            {tx.gatewayRef || 'Chưa có mã tham chiếu'}
                          </span>
                          <span className="font-semibold tabular-nums text-zinc-900">
                            {formatVnd(tx.amount)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop payment table */}
                <div className="hidden overflow-x-auto rounded-xl border border-zinc-200/70 sm:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-zinc-50/70">
                        <TableHead>Mã giao dịch</TableHead>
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
                            className="py-8 text-center text-sm text-zinc-500"
                          >
                            Chưa có giao dịch phù hợp.
                          </TableCell>
                        </TableRow>
                      ) : (
                        payments.map((tx) => (
                          <TableRow key={tx.transactionId} className="hover:bg-zinc-50/50">
                            <TableCell>
                              <div className="font-mono text-xs font-semibold text-zinc-800">
                                {tx.transactionId.slice(0, 14)}...
                              </div>
                              <div className="text-xs text-zinc-500">
                                {tx.method} · {tx.feeId}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
                                {tx.studentId}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-semibold tabular-nums text-zinc-900">
                              {formatVnd(tx.amount)}
                            </TableCell>
                            <TableCell>
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${txPillMap[tx.status].className}`}
                              >
                                {txPillMap[tx.status].label}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs tabular-nums text-zinc-500">
                              {tx.gatewayRef || '—'}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                  Tạo khoản thu mới
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-zinc-500">
                  Phát hành khoản học phí mới cho sinh viên
                </CardDescription>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Plus className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-0">
            <form
              onSubmit={handleSubmit(onCreateTuition)}
              className="space-y-3.5"
            >
              {createErr && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{createErr}</AlertDescription>
                </Alert>
              )}
              {createMsg && (
                <Alert className="flex items-center justify-between rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <AlertDescription>{createMsg}</AlertDescription>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreateMsg(null)}
                    className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </Alert>
              )}

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  Mã sinh viên
                </Label>
                <Input
                  className="rounded-xl"
                  placeholder="VD: SV001"
                  {...register('studentId')}
                />
                {errors.studentId && (
                  <p className="text-xs text-red-600">
                    {errors.studentId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  Học kỳ
                </Label>
                <Input className="rounded-xl" {...register('semester')} />
                {errors.semester && (
                  <p className="text-xs text-red-600">
                    {errors.semester.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  Tên khoản thu
                </Label>
                <Input
                  className="rounded-xl"
                  placeholder="VD: Học phí học kỳ phụ"
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-zinc-700">
                  Số tiền (VND)
                </Label>
                <Input
                  className="rounded-xl tabular-nums"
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
                <Label className="text-xs font-medium text-zinc-700">
                  Hạn đóng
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

              <Button
                type="submit"
                className="w-full rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang tạo...' : 'Tạo khoản thu'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
