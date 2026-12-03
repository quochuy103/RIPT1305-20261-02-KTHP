import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PaymentUpdatedEvent } from '@/types/portal';

const FINANCE_WS_URL =
  import.meta.env.VITE_FINANCE_WS_URL || 'http://localhost:3002';

export function usePaymentSocket(
  transactionId: string | null,
  onPaymentUpdated: (event: PaymentUpdatedEvent) => void,
) {
  const token = useAuthStore((s) => s.accessToken);
  const callbackRef = useRef(onPaymentUpdated);
  callbackRef.current = onPaymentUpdated;

  useEffect(() => {
    if (!transactionId || !token) return;

    const socket = io(FINANCE_WS_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
    });

    const joinRoom = () => {
      socket.emit('payment:join', { transactionId });
    };

    socket.on('auth:who-are-you', () => {
      socket.emit('auth:identify', { token });
    });

    socket.on('auth:verified', () => {
      joinRoom();
    });

    socket.on('connect', () => {
      joinRoom();
    });

    socket.on('payment:updated', (payload: PaymentUpdatedEvent) => {
      if (payload?.transactionId === transactionId) {
        callbackRef.current(payload);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [transactionId, token]);
}
