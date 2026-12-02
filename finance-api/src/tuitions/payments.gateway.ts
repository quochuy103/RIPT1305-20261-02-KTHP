import { InjectRepository } from '@nestjs/typeorm';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { PaymentTransactionEntity } from './entities/payment-transaction.entity';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class PaymentsGateway {
  @WebSocketServer()
  server!: Server;

  constructor(
    @InjectRepository(PaymentTransactionEntity)
    private readonly paymentRepo: Repository<PaymentTransactionEntity>,
  ) {}

  @SubscribeMessage('payment:join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { transactionId?: string },
  ) {
    if (payload?.transactionId) {
      const room = `txn:${payload.transactionId}`;
      void client.join(room);

      const existing = await this.paymentRepo.findOne({
        where: { transactionId: payload.transactionId },
      });
      if (existing && existing.status !== 'PENDING') {
        client.emit('payment:updated', {
          transactionId: existing.transactionId,
          studentId: existing.studentId,
          feeId: existing.feeId,
          status: existing.status,
          amount: existing.amount,
          gatewayRef: existing.gatewayRef,
          completedAt: existing.completedAt,
        });
      }

      return { joined: room };
    }
    return { joined: null };
  }

  emitPaymentUpdated(
    transactionId: string,
    data: {
      transactionId: string;
      studentId: string;
      feeId: string;
      status: string;
      amount: number;
      gatewayRef: string | null;
      completedAt: string | null;
    },
  ) {
    if (!this.server) return;
    this.server.to(`txn:${transactionId}`).emit('payment:updated', data);
  }
}
