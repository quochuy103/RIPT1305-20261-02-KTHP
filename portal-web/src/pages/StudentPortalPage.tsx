import {
  Award,
  BookMarked,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  ReceiptText,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { InvoiceModal } from '@/components/InvoiceModal';
import { NoticePopup } from '@/components/NoticePopup';
import { PaymentQrModal } from '@/components/PaymentQrModal';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLearningCard } from '@/components/StudentLearningCard';
import { StudentPaymentHistoryCard } from '@/components/StudentPaymentHistoryCard';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePortalStore } from '@/stores/usePortalStore';
import type { PaymentInitResponse, PaymentTransaction } from '@/types/portal';

type StudentTab = 'overview' | 'learning' | 'finance' | 'history';

interface PaidNoticeState {
  message: string;
  transactionId?: string;
  emailSentMsg?: string | null;
  sendingEmail?: boolean;
}

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

export function StudentPortalPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const studentId = user?.studentId || 'SV001';
  const { academic, learning, finance, isRefreshing, refresh } =
    useStudentPortal(studentId);
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: StudentTab =
    rawTab === 'learning' || rawTab === 'finance' || rawTab === 'history'
      ? rawTab
      : 'overview';
  const [qrSession, setQrSession] = useState<PaymentInitResponse | null>(null);
  const [paidNotice, setPaidNotice] = useState<PaidNoticeState | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [invoiceTxId, setInvoiceTxId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleUploadAvatar = async (avatarUrl: string) => {
    await portalApi.updateStudentAvatar(studentId, avatarUrl);
    setToastMsg(t('academicCard.avatarUpdated'));
    await refresh();
  };

  const inProgressCourses = useMemo(
    () =>
      (learning.data?.courses || []).filter((c) => c.status === 'IN_PROGRESS'),
    [learning.data],
  );
  const latestSuccessTx = useMemo(
    () => payments.find((tx) => tx.status === 'SUCCESS') ?? null,
    [payments],
  );

  const handleExportTranscript = () => {
    const stu = academic.data;
    const courses = learning.data?.courses;
    if (!stu || !courses) return;
    const esc = (v: string | number | null | undefined) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      [
        t('fields.studentId'),
        t('fields.fullName'),
        t('fields.className'),
        t('fields.major'),
        t('fields.cohort'),
        t('fields.gpa'),
      ]
        .map(esc)
        .join(','),
      [
        stu.studentId,
        stu.fullName,
        stu.className || '',
        stu.major,
        stu.cohort,
        stu.gpa.toFixed(2),
      ]
        .map(esc)
        .join(','),
      '',
      [
        t('home.courseCode'),
        t('home.courseName'),
        t('home.credits'),
        t('fields.semester'),
        t('home.score'),
        t('fields.status'),
      ]
        .map(esc)
        .join(','),
      ...courses.map((c) =>
        [
          c.courseCode,
          c.courseName,
          c.credits,
          c.semester,
          c.score !== null ? c.score.toFixed(1) : '',
          t(`courseStatus.${c.status}`),
        ]
          .map(esc)
          .join(','),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stu.studentId}-transcript.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getValidPayments = usePortalStore((s) => s.getValidPayments);
  const setPaymentsCache = usePortalStore((s) => s.setPaymentsCache);
  const invalidatePayments = usePortalStore((s) => s.invalidatePayments);
  const invalidateFinanceList = usePortalStore((s) => s.invalidateFinanceList);

  const loadPayments = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        const cached = getValidPayments(studentId);
        if (cached) {
          setPayments(cached);
          setPaymentsLoading(false);
          setPaymentsError(null);
          return;
        }
      }
      setPaymentsLoading(true);
      setPaymentsError(null);
      try {
        const list = await portalApi.getStudentPayments(studentId);
        setPayments(list);
        setPaymentsCache(studentId, list);
      } catch (err) {
        setPaymentsError(
          err instanceof Error
            ? err.message
            : 'Không thể tải lịch sử giao dịch.',
        );
      } finally {
        setPaymentsLoading(false);
      }
    },
    [studentId, getValidPayments, setPaymentsCache],
  );

  useEffect(() => {
    void loadPayments(false);
  }, [loadPayments]);

  useEffect(() => {
    if (activeTab === 'history') {
      void loadPayments(false);
    }
  }, [activeTab, loadPayments]);

  const handleManualRefresh = () => {
    setPaidNotice(null);
    invalidatePayments(studentId);
    void refresh();
    void loadPayments(true);
  };

  const handleStartPayment = async (feeId: string) => {
    setPaidNotice(null);
    const session = await portalApi.initOneTimePayment(
      studentId,
      feeId,
      'VIETQR',
    );
    invalidatePayments(studentId);
    void loadPayments(true);
    setQrSession(session);
  };

  const handleSendQuickInvoiceEmail = async (txId: string) => {
    setPaidNotice((prev) => (prev ? { ...prev, sendingEmail: true } : prev));
    try {
      const res = await portalApi.sendInvoiceEmail(txId);
      setPaidNotice((prev) =>
        prev
          ? { ...prev, sendingEmail: false, emailSentMsg: res.message }
          : prev,
      );
    } catch (err) {
      setPaidNotice((prev) =>
        prev
          ? {
              ...prev,
              sendingEmail: false,
              emailSentMsg:
                err instanceof Error
                  ? err.message
                  : 'Không thể gửi hóa đơn về email.',
            }
          : prev,
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {t('studentPortal.greeting', { name: user?.fullName })}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {t('studentPortal.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'overview' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5 rounded-xl bg-white text-xs"
              disabled={!academic.data || !learning.data}
              onClick={handleExportTranscript}
            >
              <Download className="h-3.5 w-3.5" />
              {t('home.exportTranscript')}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing || paymentsLoading}
            className="gap-1.5 rounded-xl bg-white text-xs"
            onClick={handleManualRefresh}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing || paymentsLoading ? 'animate-spin' : ''}`}
            />
            {t('common.refreshData')}
          </Button>
        </div>
      </div>

      {paidNotice &&
        createPortal(
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            onClick={() => setPaidNotice(null)}
          >
            <div
              className="relative w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPaidNotice(null)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
                title={t('common.close')}
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-start gap-3 pr-6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-zinc-900">
                    {paidNotice.message}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600">
                    {t('invoice.emailNotice')}
                  </p>
                  {paidNotice.emailSentMsg && (
                    <p className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700">
                      {paidNotice.emailSentMsg}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                {paidNotice.transactionId && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1.5 rounded-xl border-emerald-300 bg-white text-xs text-emerald-800 hover:bg-emerald-50"
                      onClick={() => setInvoiceTxId(paidNotice.transactionId!)}
                    >
                      <ReceiptText className="h-3.5 w-3.5" />
                      {t('history.viewInvoice')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="gap-1.5 rounded-xl bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                      disabled={paidNotice.sendingEmail}
                      onClick={() =>
                        void handleSendQuickInvoiceEmail(paidNotice.transactionId!)
                      }
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {paidNotice.sendingEmail
                        ? t('invoice.sendingEmail')
                        : t('invoice.sendEmail')}
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="rounded-xl text-xs text-zinc-600 hover:bg-zinc-100"
                  onClick={() => setPaidNotice(null)}
                >
                  {t('common.close')}
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* 1. 4 Quick KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => navigate('/?tab=learning')}
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-indigo-300"
            >
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Award className="h-3.5 w-3.5 text-indigo-500" />
                {t('fields.gpaCumulative')}
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-indigo-600">
                {academic.data ? academic.data.gpa.toFixed(2) : '—'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/?tab=learning')}
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-indigo-300"
            >
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
                {t('home.completedCredits')}
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-900">
                {learning.data
                  ? `${learning.data.summary.completedCredits} ${t('home.creditsUnit')}`
                  : '—'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/?tab=finance')}
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-indigo-300"
            >
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Wallet className="h-3.5 w-3.5 text-zinc-400" />
                {t('fields.remainingDebt')}
              </p>
              <p
                className={`mt-1.5 truncate text-xl font-bold tabular-nums ${
                  (finance.data?.summary.remainingDebt ?? 0) > 0
                    ? 'text-rose-600'
                    : 'text-emerald-700'
                }`}
              >
                {finance.data
                  ? formatVnd(finance.data.summary.remainingDebt)
                  : '—'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/?tab=learning')}
              className="rounded-2xl border border-zinc-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-indigo-300"
            >
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                {t('studentPortal.inProgressCount')}
              </p>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-zinc-900">
                {learning.data
                  ? t('studentPortal.coursesUnit', {
                      count: inProgressCourses.length,
                    })
                  : '—'}
              </p>
            </button>
          </div>

          <StudentAcademicCard
            state={academic}
            onUploadAvatar={handleUploadAvatar}
          />

          {/* 3. Recent Activity */}
          <Card className="rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
                {t('studentPortal.recentActivity')}
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500">
                {t('studentPortal.recentActivityDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-0 text-xs">
              {!latestSuccessTx && inProgressCourses.length === 0 ? (
                <p className="py-4 text-center text-zinc-500">
                  {t('studentPortal.noRecentActivity')}
                </p>
              ) : (
                <>
                  {latestSuccessTx && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/40 px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <div>
                          <p className="font-medium text-zinc-900">
                            {t('studentPortal.latestPayment')}:{' '}
                            <span className="font-mono">
                              {latestSuccessTx.transactionId}
                            </span>
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {latestSuccessTx.feeId} ·{' '}
                            {formatVnd(latestSuccessTx.amount)}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 rounded-lg bg-white px-2.5 text-[11px]"
                        onClick={() =>
                          setInvoiceTxId(latestSuccessTx.transactionId)
                        }
                      >
                        <ReceiptText className="h-3 w-3" />
                        {t('history.viewInvoice')}
                      </Button>
                    </div>
                  )}

                  {inProgressCourses.slice(0, 3).map((course) => (
                    <div
                      key={course.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-semibold text-zinc-700">
                          {course.courseCode}
                        </span>{' '}
                        <span className="font-medium text-zinc-900">
                          {course.courseName}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        {t('courseStatus.IN_PROGRESS')}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'learning' && <StudentLearningCard state={learning} />}

      {activeTab === 'finance' && (
        <StudentFinanceCard
          state={finance}
          allowPayment
          onStartPayment={handleStartPayment}
        />
      )}

      {activeTab === 'history' && (
        <StudentPaymentHistoryCard
          payments={payments}
          loading={paymentsLoading}
          error={paymentsError}
          onViewInvoice={(txId) => setInvoiceTxId(txId)}
        />
      )}

      <PaymentQrModal
        session={qrSession}
        onClose={() => setQrSession(null)}
        onPaymentSucceeded={() => {
          setPaidNotice({
            message: `Thanh toán thành công${qrSession ? ` khoản "${qrSession.title}"` : ''}!`,
            transactionId: qrSession?.transactionId,
          });
          invalidatePayments(studentId);
          invalidateFinanceList();
          void refresh();
          void loadPayments(true);
        }}
      />

      <InvoiceModal
        transactionId={invoiceTxId}
        onClose={() => setInvoiceTxId(null)}
      />

      <NoticePopup message={toastMsg} onClose={() => setToastMsg(null)} />
    </div>
  );
}
