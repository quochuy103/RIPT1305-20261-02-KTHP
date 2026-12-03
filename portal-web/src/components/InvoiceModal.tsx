import { CheckCircle2, Mail, ReceiptText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { portalApi } from '@/lib/api';
import type { InvoiceDetail } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

interface InvoiceModalProps {
  transactionId: string | null;
  onClose: () => void;
}

export function InvoiceModal({ transactionId, onClose }: InvoiceModalProps) {
  const { t } = useTranslation();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  useEffect(() => {
    if (!transactionId) {
      setInvoice(null);
      setError(null);
      setEmailResult(null);
      setEmailError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setEmailResult(null);
    setEmailError(null);

    portalApi
      .getPaymentInvoice(transactionId)
      .then((data) => {
        if (!cancelled) {
          setInvoice(data);
          setEmailInput(data.recipientEmail || '');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Không thể tải hóa đơn.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transactionId]);

  if (!transactionId) return null;

  const handleSendEmail = async () => {
    if (!invoice) return;
    setSendingEmail(true);
    setEmailResult(null);
    setEmailError(null);
    try {
      const res = await portalApi.sendInvoiceEmail(
        invoice.transactionId,
        emailInput.trim() || undefined,
      );
      setEmailResult(res.message);
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : 'Không thể gửi hóa đơn qua email.',
      );
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {t('invoice.title')}
            </h2>
            <p className="text-xs text-zinc-500">
              {invoice ? invoice.invoiceNumber : t('common.loading')}
            </p>
          </div>
        </div>

        {loading && (
          <div className="animate-pulse space-y-3 py-4">
            <div className="h-20 rounded-xl bg-zinc-100" />
            <div className="h-28 rounded-xl bg-zinc-100" />
          </div>
        )}

        {!loading && error && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!loading && invoice && (
          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 text-sm">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-zinc-500">{t('invoice.student')}</p>
                  <p className="font-semibold text-zinc-900">
                    {invoice.studentName} ({invoice.studentId})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">{t('invoice.paidAt')}</p>
                  <p className="font-medium text-zinc-800">
                    {new Date(invoice.paidAt).toLocaleString('vi-VN')}
                  </p>
                </div>
                {(invoice.major || invoice.cohort) && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-zinc-500">{t('invoice.majorCohort')}</p>
                    <p className="font-medium text-zinc-800">
                      {invoice.major || '—'}
                      {invoice.cohort ? ` · ${invoice.cohort}` : ''}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200/80 p-4 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('invoice.feeItem')}</span>
                <span className="text-right font-medium text-zinc-900">
                  {invoice.feeTitle}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('invoice.feeAndSemester')}</span>
                <span className="text-right text-zinc-700">
                  {invoice.feeId} · {invoice.semester}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('invoice.method')}</span>
                <span className="text-right text-zinc-700">
                  {invoice.method}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('invoice.transactionId')}</span>
                <span className="text-right font-mono text-xs text-zinc-700">
                  {invoice.transactionId}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">{t('invoice.gatewayRef')}</span>
                <span className="text-right font-mono text-xs text-zinc-700">
                  {invoice.gatewayRef || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-zinc-100 pt-2.5">
                <span className="font-semibold text-zinc-900">
                  {t('invoice.totalPaid')}
                </span>
                <span className="text-base font-bold tabular-nums text-emerald-600">
                  {formatVnd(invoice.amount)}
                </span>
              </div>
            </div>

            {/* Opt-in email invoice notice & action */}
            <div className="space-y-3 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-4">
              <p className="text-xs leading-relaxed text-zinc-700">
                {t('invoice.emailNotice')}
              </p>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-email" className="text-xs text-zinc-600">
                  {t('invoice.emailRecipient')}
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="invoice-email"
                    type="email"
                    className="rounded-xl bg-white"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="an.n.v.sv001@ptit.stu.edu.vn"
                  />
                  <Button
                    type="button"
                    className="shrink-0 gap-1.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                    disabled={sendingEmail || !emailInput.trim()}
                    onClick={() => void handleSendEmail()}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {sendingEmail
                      ? t('invoice.sendingEmail')
                      : t('invoice.sendEmail')}
                  </Button>
                </div>
              </div>

              {emailResult && (
                <Alert className="rounded-xl border-emerald-200 bg-emerald-50 text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <AlertDescription>{emailResult}</AlertDescription>
                </Alert>
              )}

              {emailError && (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{emailError}</AlertDescription>
                </Alert>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                onClick={onClose}
              >
                {t('common.close')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
