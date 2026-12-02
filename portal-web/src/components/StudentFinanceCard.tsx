import { AlertCircle, CheckCircle2, QrCode, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  SemesterSummary,
  SliceResult,
  TuitionResponse,
} from '@/types/portal';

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
  const { t } = useTranslation();
  const [creatingQrId, setCreatingQrId] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<string>('ALL');

  const semesters = useMemo(() => {
    if (!state.data) return [];
    if (state.data.semesters && state.data.semesters.length > 0) {
      return state.data.semesters;
    }
    return Array.from(
      new Set(state.data.items.map((item) => item.semester).filter(Boolean)),
    ).sort();
  }, [state.data]);

  const activeSemester =
    selectedSemester !== 'ALL' && semesters.includes(selectedSemester)
      ? selectedSemester
      : 'ALL';

  const displayedItems = useMemo(() => {
    if (!state.data) return [];
    if (activeSemester === 'ALL') return state.data.items;
    return state.data.items.filter((item) => item.semester === activeSemester);
  }, [state.data, activeSemester]);

  const semesterSummaries: SemesterSummary[] = useMemo(() => {
    if (!state.data) return [];
    if (state.data.semesterSummaries && state.data.semesterSummaries.length > 0) {
      return state.data.semesterSummaries;
    }
    return semesters.map((sem) => {
      const semRows = state.data!.items.filter((r) => r.semester === sem);
      return {
        semester: sem,
        totalAmount: semRows.reduce((s, r) => s + r.amount, 0),
        paidAmount: semRows.reduce((s, r) => s + r.paidAmount, 0),
        remainingDebt: semRows.reduce((s, r) => s + r.remainingAmount, 0),
        itemsCount: semRows.length,
        paidCount: semRows.filter((r) => r.status === 'PAID').length,
      };
    });
  }, [state.data, semesters]);

  const displayedSummary = useMemo(() => {
    if (!state.data) {
      return { totalAmount: 0, paidAmount: 0, remainingDebt: 0 };
    }
    if (activeSemester === 'ALL') {
      return state.data.summary;
    }
    return {
      totalAmount: displayedItems.reduce((s, item) => s + item.amount, 0),
      paidAmount: displayedItems.reduce((s, item) => s + item.paidAmount, 0),
      remainingDebt: displayedItems.reduce(
        (s, item) => s + item.remainingAmount,
        0,
      ),
    };
  }, [state.data, activeSemester, displayedItems]);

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
          : t('financeCard.qrError'),
      );
    } finally {
      setCreatingQrId(null);
    }
  };

  const paidPercent =
    displayedSummary.totalAmount > 0
      ? Math.round(
          (displayedSummary.paidAmount / displayedSummary.totalAmount) * 100,
        )
      : 0;

  return (
    <Card className="flex flex-col rounded-2xl border-zinc-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-zinc-900">
              {t('financeCard.title')}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-zinc-500">
              {t('financeCard.subtitle')}
            </CardDescription>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col pt-0">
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
                ? t('financeCard.err503')
                : state.httpStatus === 404
                  ? t('financeCard.err404')
                  : t('financeCard.errDefault')}
            </AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        {!state.loading && !state.error && !state.data && (
          <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-zinc-500">
            <Wallet className="mb-2 h-8 w-8 text-zinc-300" />
            {t('financeCard.empty')}
          </div>
        )}

        {!state.loading && state.data && (
          <div className="space-y-4">
            {semesters.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/50 px-3 py-2">
                <span className="text-xs font-medium text-zinc-600">
                  {t('financeCard.filterLabel')}
                </span>
                <select
                  aria-label={t('fields.semester')}
                  value={activeSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  className="h-8 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 outline-none focus:border-indigo-500"
                >
                  <option value="ALL">
                    {t('common.allSemesters')} ({semesters.length})
                  </option>
                  {semesters.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-3">
                <p className="text-xs text-zinc-500">{t('fields.totalMustPay')}</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-zinc-900">
                  {formatVnd(displayedSummary.totalAmount)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3">
                <p className="text-xs text-emerald-700">{t('fields.paidAmount')}</p>
                <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700">
                  {formatVnd(displayedSummary.paidAmount)}
                </p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  displayedSummary.remainingDebt > 0
                    ? 'border-rose-200/80 bg-rose-50/50'
                    : 'border-emerald-200/70 bg-emerald-50/50'
                }`}
              >
                <p
                  className={`text-xs ${
                    displayedSummary.remainingDebt > 0
                      ? 'text-rose-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {t('fields.remainingDebt')}
                </p>
                <p
                  className={`mt-1 text-sm font-bold tabular-nums ${
                    displayedSummary.remainingDebt > 0
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {formatVnd(displayedSummary.remainingDebt)}
                </p>
              </div>
            </div>

            {semesterSummaries.length > 1 && activeSemester === 'ALL' && (
              <div className="space-y-1.5 rounded-xl border border-zinc-200/70 bg-zinc-50/40 p-3">
                <p className="text-xs font-semibold text-zinc-700">
                  {t('financeCard.semesterSummaryTitle')}
                </p>
                <div className="space-y-1.5">
                  {semesterSummaries.map((s) => (
                    <button
                      key={s.semester}
                      type="button"
                      onClick={() => setSelectedSemester(s.semester)}
                      className="flex w-full items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-indigo-50/60"
                    >
                      <span className="font-medium text-zinc-800">
                        {s.semester}{' '}
                        {t('financeCard.itemsRatio', {
                          paid: s.paidCount,
                          total: s.itemsCount,
                        })}
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          s.remainingDebt > 0
                            ? 'text-rose-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {s.remainingDebt > 0
                          ? `${t('fields.remainingDebt')} ${formatVnd(s.remainingDebt)}`
                          : t('studentPortal.completed')}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>{t('studentPortal.progress')}</span>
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

            <div className="space-y-2.5">
              {displayedItems.map((item) => (
                <div
                  key={item.feeId}
                  className="space-y-2 rounded-xl border border-zinc-200/70 bg-white p-3 transition-colors hover:border-zinc-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {item.semester} · {t('financeCard.duePrefix')}: {item.dueDate}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${tuitionPillMap[item.status].className}`}
                    >
                      {t(`status.${item.status}`)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-2.5">
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <div>
                        <span className="text-xs text-zinc-500">
                          {t('fields.remainingDebt')}:{' '}
                        </span>
                        <span
                          className={`text-sm font-bold tabular-nums ${
                            item.remainingAmount > 0
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {formatVnd(item.remainingAmount)}
                        </span>
                      </div>
                      <span className="text-xs tabular-nums text-zinc-400">
                        {t('financeCard.totalPrefix')}: {formatVnd(item.amount)}
                      </span>
                    </div>

                    {allowPayment && item.remainingAmount > 0 && onStartPayment ? (
                      <Button
                        type="button"
                        size="sm"
                        className="gap-1.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800"
                        disabled={creatingQrId === item.feeId}
                        onClick={() => void handlePay(item.feeId)}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        {creatingQrId === item.feeId
                          ? t('studentPortal.creatingQr')
                          : t('studentPortal.payNow')}
                      </Button>
                    ) : item.remainingAmount === 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('studentPortal.completed')}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
