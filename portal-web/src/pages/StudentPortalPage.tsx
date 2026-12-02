import { CheckCircle2, Mail, ReceiptText, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InvoiceModal } from '@/components/InvoiceModal';
import { PaymentQrModal } from '@/components/PaymentQrModal';
import { StudentAcademicCard } from '@/components/StudentAcademicCard';
import { StudentFinanceCard } from '@/components/StudentFinanceCard';
import { StudentLearningCard } from '@/components/StudentLearningCard';
import { StudentPaymentHistoryCard } from '@/components/StudentPaymentHistoryCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useStudentPortal } from '@/hooks/useStudentPortal';
import { portalApi } from '@/lib/api';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PaymentInitResponse, PaymentTransaction } from '@/types/portal';

type StudentTab = 'overview' | 'learning' | 'finance' | 'history';

interface PaidNoticeState {
  message: string;
  transactionId?: string;
  emailSentMsg?: string | null;
  sendingEmail?: boolean;
}

export function StudentPortalPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const studentId = user?.studentId || 'SV001';
  const { academic, learning, finance, isRefreshing, refresh } =
    useStudentPortal(studentId);
  const [qrSession, setQrSession] = useState<PaymentInitResponse | null>(null);
  const [activeTab, setActiveTab] = useState<StudentTab>('overview');
  const [paidNotice, setPaidNotice] = useState<PaidNoticeState | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [invoiceTxId, setInvoiceTxId] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError(null);
    try {
      const list = await portalApi.getStudentPayments(studentId);
      setPayments(list);
    } catch (err) {
      setPaymentsError(
        err instanceof Error
          ? err.message
          : 'Không thể tải lịch sử giao dịch.',
      );
    } finally {
      setPaymentsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleManualRefresh = () => {
    setPaidNotice(null);
    void refresh();
    void loadPayments();
  };

  const handleStartPayment = async (feeId: string) => {
    setPaidNotice(null);
    const session = await portalApi.initOneTimePayment(
      studentId,
      feeId,
      'VIETQR',
    );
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

  const tabs: Array<{ id: StudentTab; label: string }> = [
    { id: 'overview', label: t('studentPortal.tabOverview') },
    { id: 'learning', label: t('studentPortal.tabLearning') },
    { id: 'finance', label: t('studentPortal.tabFinance') },
    { id: 'history', label: t('studentPortal.tabHistory') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              {t('studentPortal.greeting', { name: user?.fullName })}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {t('studentPortal.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing || paymentsLoading}
          className="w-full gap-1.5 rounded-xl bg-white sm:w-auto"
          onClick={handleManualRefresh}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing || paymentsLoading ? 'animate-spin' : ''}`}
          />
          {t('common.refreshData')}
        </Button>
      </div>

      {paidNotice && (
        <Alert className="rounded-xl border-emerald-200 bg-emerald-50 text-emerald-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div className="space-y-1 text-sm">
                <AlertDescription className="font-medium text-emerald-900">
                  {paidNotice.message}
                </AlertDescription>
                <p className="text-xs text-emerald-800">
                  {t('invoice.emailNotice')}
                </p>
                {paidNotice.emailSentMsg && (
                  <p className="text-xs font-medium text-indigo-700">
                    {paidNotice.emailSentMsg}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {paidNotice.transactionId && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5 rounded-xl border-emerald-300 bg-white text-xs text-emerald-800 hover:bg-emerald-100"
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
              <button
                type="button"
                onClick={() => setPaidNotice(null)}
                className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                title={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Alert>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <StudentAcademicCard state={academic} />
          <StudentFinanceCard
            state={finance}
            allowPayment
            onStartPayment={handleStartPayment}
          />
          <StudentLearningCard state={learning} />
          <StudentPaymentHistoryCard
            payments={payments}
            loading={paymentsLoading}
            error={paymentsError}
            onViewInvoice={(txId) => setInvoiceTxId(txId)}
          />
        </div>
      )}

      {activeTab === 'learning' && <StudentLearningCard state={learning} />}

      {activeTab === 'finance' && (
        <div className="space-y-6">
          <StudentFinanceCard
            state={finance}
            allowPayment
            onStartPayment={handleStartPayment}
          />
          <StudentPaymentHistoryCard
            payments={payments}
            loading={paymentsLoading}
            error={paymentsError}
            onViewInvoice={(txId) => setInvoiceTxId(txId)}
          />
        </div>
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
          void refresh();
          void loadPayments();
        }}
      />

      <InvoiceModal
        transactionId={invoiceTxId}
        onClose={() => setInvoiceTxId(null)}
      />
    </div>
  );
}
