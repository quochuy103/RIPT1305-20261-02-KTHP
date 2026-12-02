import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import type { PaymentUpdatedEvent } from '@/types/portal';

const FINANCE_WS_URL =
  import.meta.env.VITE_FINANCE_WS_URL || 'http://localhost:3002';

export function usePaymentSocket(
  transactionId: string | null,
  onPaymentUpdated: (event: PaymentUpdatedEvent) => void,
) {
  const callbackRef = useRef(onPaymentUpdated);
  callbackRef.current = onPaymentUpdated;

  useEffect(() => {
    if (!transactionId) return;

    const socket = io(FINANCE_WS_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      socket.emit('payment:join', { transactionId });
    });

    socket.on('payment:updated', (payload: PaymentUpdatedEvent) => {
      if (payload?.transactionId === transactionId) {
        callbackRef.current(payload);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [transactionId]);
}
