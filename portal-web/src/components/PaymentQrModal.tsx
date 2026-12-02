import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  X,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { usePaymentSocket } from '@/hooks/usePaymentSocket';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PaymentInitResponse, PaymentUpdatedEvent } from '@/types/portal';

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

interface PaymentQrModalProps {
  session: PaymentInitResponse | null;
  onClose: () => void;
  onPaymentSucceeded: () => void;
}

export function PaymentQrModal({
  session,
  onClose,
  onPaymentSucceeded,
}: PaymentQrModalProps) {
  const [txResult, setTxResult] = useState<PaymentUpdatedEvent | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const isTokenExpired = useAuthStore((s) => s.isTokenExpired);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setTxResult(null);
    if (!session) return;

    const updateTimer = () => {
      if (isTokenExpired()) {
        onCloseRef.current();
        return;
      }
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(session.expiresAt).getTime() - Date.now()) / 1000,
        ),
      );
      setSecondsLeft(diff);
      if (diff === 0) {
        setTxResult((prev) =>
          prev ?? {
            transactionId: session.transactionId,
            studentId: session.studentId,
            feeId: session.feeId,
            status: 'EXPIRED',
            amount: session.amount,
            gatewayRef: null,
            completedAt: new Date().toISOString(),
          },
        );
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [session?.transactionId, isTokenExpired]);

  usePaymentSocket(session?.transactionId || null, (event) => {
    setTxResult(event);
    if (event.status === 'SUCCESS') {
      onPaymentSucceeded();
    }
  });

  useEffect(() => {
    if (txResult?.status === 'SUCCESS') {
      const closeTimer = setTimeout(() => {
        onCloseRef.current();
      }, 1200);
      return () => clearTimeout(closeTimer);
    }
  }, [txResult?.status]);

  if (!session) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              One-Time QR · {session.method}
            </span>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-zinc-900">
              Thanh toán học phí
            </h2>
            <p className="text-xs text-zinc-500">{session.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-zinc-200/70 bg-[#F7F8FA] p-5 text-center">
          {txResult ? (
            txResult.status === 'SUCCESS' ? (
              <div className="space-y-3 py-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <p className="text-lg font-bold text-emerald-700">
                  Thanh toán thành công!
                </p>
                <p className="text-sm text-zinc-600">
                  Số tiền:{' '}
                  <strong className="tabular-nums">
                    {formatVnd(txResult.amount)}
                  </strong>
                </p>
                {txResult.gatewayRef && (
                  <p className="text-xs text-zinc-500">
                    Mã tham chiếu: {txResult.gatewayRef}
                  </p>
                )}
              </div>
            ) : (
              <Alert variant="destructive" className="rounded-xl text-left">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>
                  {txResult.status === 'EXPIRED'
                    ? 'Mã QR đã hết hạn'
                    : 'Giao dịch thất bại'}
                </AlertTitle>
                <AlertDescription>
                  Vui lòng đóng và tạo lại giao dịch mới nếu cần thanh toán.
                </AlertDescription>
              </Alert>
            )
          ) : (
            <>
              <div className="mx-auto inline-block rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs">
                <QRCodeSVG value={session.qrUrl} size={184} />
              </div>
              <p className="mt-3.5 text-2xl font-bold tabular-nums text-zinc-900">
                {formatVnd(session.amount)}
              </p>
              <div className="mt-2 space-y-1.5 text-xs text-zinc-600">
                <p>
                  Nội dung CK:{' '}
                  <span className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-zinc-800">
                    {session.transferContent}
                  </span>
                </p>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium tabular-nums text-amber-700">
                    <Clock className="h-3.5 w-3.5" />
                    Còn {mins}:{secs}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-zinc-500">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                    Đang chờ quét QR...
                  </span>
                </div>
              </div>
              <div className="mt-3.5">
                <a
                  href={session.qrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                >
                  Mở trang thanh toán trực tiếp
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={onClose}
          >
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
