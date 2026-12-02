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
import { Badge } from '@/components/ui/badge';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge variant="secondary">One-Time QR · {session.method}</Badge>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Thanh toán học phí
            </h2>
            <p className="text-sm text-slate-500">{session.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-center">
          {txResult ? (
            txResult.status === 'SUCCESS' ? (
              <div className="space-y-3 py-4">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <p className="text-lg font-bold text-emerald-700">
                  Thanh toán thành công!
                </p>
                <p className="text-sm text-slate-600">
                  Số tiền: <strong>{formatVnd(txResult.amount)}</strong>
                </p>
                {txResult.gatewayRef && (
                  <p className="text-xs text-slate-500">
                    Mã tham chiếu: {txResult.gatewayRef}
                  </p>
                )}
              </div>
            ) : (
              <Alert variant="destructive" className="text-left">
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
              <div className="mx-auto inline-block rounded-xl border bg-white p-3 shadow-xs">
                <QRCodeSVG value={session.qrUrl} size={180} />
              </div>
              <p className="mt-3 text-xl font-extrabold text-emerald-700">
                {formatVnd(session.amount)}
              </p>
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p>
                  Nội dung CK: <strong>{session.transferContent}</strong>
                </p>
                <p className="inline-flex items-center gap-1 text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  Hiệu lực còn: {mins}:{secs}
                </p>
              </div>
              <div className="mt-3">
                <a
                  href={session.qrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  Mở trang thanh toán trực tiếp
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
