import {
  Award,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { portalApi } from '@/lib/api';
import { compareSemester } from '@/lib/semester';
import { usePortalStore } from '@/stores/usePortalStore';
import type { PaymentTransaction, Student, TuitionItem } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

export function AnalyticsPage() {
  const getValidStudentsList = usePortalStore((s) => s.getValidStudentsList);
  const setStudentsListCache = usePortalStore((s) => s.setStudentsListCache);
  const getValidFinanceList = usePortalStore((s) => s.getValidFinanceList);
  const setFinanceListCache = usePortalStore((s) => s.setFinanceListCache);

  const [students, setStudents] = useState<Student[]>([]);
  const [tuitions, setTuitions] = useState<TuitionItem[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const cachedStudents = !forceRefresh ? getValidStudentsList() : null;
        const cachedFinance = !forceRefresh ? getValidFinanceList() : null;

        const [stuList, tuiList, payList, semList] = await Promise.all([
          cachedStudents
            ? Promise.resolve(cachedStudents)
            : portalApi.getStudents().then((d) => {
                setStudentsListCache(d);
                return d;
              }),
          cachedFinance
            ? Promise.resolve(cachedFinance.tuitions)
            : portalApi.getAllTuitions(),
          portalApi.getPayments(),
          cachedFinance
            ? Promise.resolve(cachedFinance.semesters)
            : portalApi.getSemesters(),
        ]);

        if (!cachedFinance) {
          setFinanceListCache(tuiList, stuList, semList);
        }

        setStudents(stuList);
        setTuitions(tuiList);
        setPayments(payList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải dữ liệu thống kê.',
        );
      } finally {
        setLoading(false);
      }
    },
    [
      getValidStudentsList,
      setStudentsListCache,
      getValidFinanceList,
      setFinanceListCache,
    ],
  );

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const kpis = useMemo(() => {
    const avgGpa =
      students.length > 0
        ? students.reduce((s, st) => s + st.gpa, 0) / students.length
        : 0;
    const totalAmount = tuitions.reduce((s, t) => s + t.amount, 0);
    const totalPaid = tuitions.reduce((s, t) => s + t.paidAmount, 0);
    const collectRate = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;
    const successCount = payments.filter((p) => p.status === 'SUCCESS').length;
    return {
      studentCount: students.length,
      avgGpa,
      totalAmount,
      totalPaid,
      collectRate,
      successCount,
    };
  }, [students, tuitions, payments]);

  const semesterStats = useMemo(() => {
    const map = new Map<
      string,
      { semester: string; total: number; paid: number; debt: number }
    >();
    for (const item of tuitions) {
      const cur = map.get(item.semester) ?? {
        semester: item.semester,
        total: 0,
        paid: 0,
        debt: 0,
      };
      cur.total += item.amount;
      cur.paid += item.paidAmount;
      cur.debt += Math.max(0, item.amount - item.paidAmount);
      map.set(item.semester, cur);
    }
    return Array.from(map.values()).sort((a, b) =>
      compareSemester(a.semester, b.semester),
    );
  }, [tuitions]);

  const majorStats = useMemo(() => {
    const map = new Map<
      string,
      { major: string; count: number; gpaSum: number }
    >();
    for (const st of students) {
      const cur = map.get(st.major) ?? {
        major: st.major,
        count: 0,
        gpaSum: 0,
      };
      cur.count += 1;
      cur.gpaSum += st.gpa;
      map.set(st.major, cur);
    }
    return Array.from(map.values())
      .map((m) => ({
        major: m.major,
        count: m.count,
        avgGpa: m.count > 0 ? m.gpaSum / m.count : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [students]);

  const gpaBuckets = useMemo(() => {
    const buckets = [
      { label: 'Xuất sắc (≥ 3.6)', count: 0, color: 'bg-emerald-500' },
      { label: 'Giỏi (3.2 – 3.59)', count: 0, color: 'bg-indigo-500' },
      { label: 'Khá (2.5 – 3.19)', count: 0, color: 'bg-amber-500' },
      { label: 'Trung bình (< 2.5)', count: 0, color: 'bg-rose-500' },
    ];
    for (const st of students) {
      if (st.gpa >= 3.6) buckets[0].count += 1;
      else if (st.gpa >= 3.2) buckets[1].count += 1;
      else if (st.gpa >= 2.5) buckets[2].count += 1;
      else buckets[3].count += 1;
    }
    return buckets;
  }, [students]);

  const maxMajorCount = Math.max(1, ...majorStats.map((m) => m.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            Thống kê & Báo cáo
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Tổng quan tình hình học vụ và tiến độ thu học phí toàn trường.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          className="gap-1.5 rounded-xl bg-white"
          onClick={() => void loadAnalytics(true)}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
          Làm mới dữ liệu
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && students.length === 0 && tuitions.length === 0 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-zinc-200/80 bg-white p-4"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-56 animate-pulse rounded-2xl border border-zinc-200/80 bg-white" />
            <div className="h-56 animate-pulse rounded-2xl border border-zinc-200/80 bg-white" />
          </div>
        </div>
      ) : (
        <>
          {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Users className="h-3.5 w-3.5 text-indigo-500" />
              Tổng sinh viên
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-900">
              {kpis.studentCount}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Award className="h-3.5 w-3.5 text-emerald-500" />
              GPA trung bình
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-indigo-600">
              {kpis.avgGpa.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Wallet className="h-3.5 w-3.5 text-amber-500" />
              Tỷ lệ thu học phí
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
              {kpis.collectRate.toFixed(1)}%
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {formatVnd(kpis.totalPaid)} / {formatVnd(kpis.totalAmount)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Giao dịch thành công
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-zinc-900">
              {kpis.successCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tuition by Semester */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              Tiến độ thu học phí theo Học kỳ
            </CardTitle>
            <CardDescription className="text-xs">
              So sánh số tiền đã thu và công nợ còn lại ở mỗi học kỳ.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {semesterStats.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                Chưa có dữ liệu học phí.
              </p>
            ) : (
              semesterStats.map((sem) => {
                const pct =
                  sem.total > 0 ? Math.round((sem.paid / sem.total) * 100) : 0;
                return (
                  <div key={sem.semester} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800">
                        {sem.semester}
                      </span>
                      <span className="tabular-nums text-zinc-600">
                        {formatVnd(sem.paid)} / {formatVnd(sem.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-rose-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* GPA Distribution */}
        <Card className="rounded-2xl border-zinc-200/80 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Award className="h-4 w-4 text-indigo-500" />
              Phân bố xếp loại GPA
            </CardTitle>
            <CardDescription className="text-xs">
              Số lượng sinh viên theo các ngưỡng GPA tích lũy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {gpaBuckets.map((b) => {
              const pct =
                students.length > 0
                  ? Math.round((b.count / students.length) * 100)
                  : 0;
              return (
                <div key={b.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800">{b.label}</span>
                    <span className="font-semibold tabular-nums text-zinc-700">
                      {b.count} SV ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full ${b.color} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Students & Avg GPA by Major */}
      <Card className="rounded-2xl border-zinc-200/80 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">
            Sĩ số & GPA trung bình theo Chuyên ngành
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {majorStats.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              Chưa có dữ liệu sinh viên.
            </p>
          ) : (
            majorStats.map((m) => (
              <div
                key={m.major}
                className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12"
              >
                <div className="text-xs font-medium text-zinc-800 sm:col-span-4">
                  {m.major}
                </div>
                <div className="sm:col-span-6">
                  <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{
                        width: `${Math.round((m.count / maxMajorCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-right text-xs tabular-nums text-zinc-600 sm:col-span-2">
                  {m.count} SV · GPA {m.avgGpa.toFixed(2)}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
}
