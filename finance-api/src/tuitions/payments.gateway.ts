import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class PaymentsGateway {
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage('payment:join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { transactionId?: string },
  ) {
    if (payload?.transactionId) {
      const room = `txn:${payload.transactionId}`;
      void client.join(room);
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
