import * as crypto from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { PaymentTransactionEntity } from './entities/payment-transaction.entity';

interface WsJwtPayload {
  sub: number;
  email: string;
  role: 'STUDENT' | 'STAFF';
  studentId: string | null;
  exp?: number;
}

function verifyHs256Jwt(token: string, secret: string): WsJwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;

  try {
    const header = JSON.parse(
      Buffer.from(headerB64, 'base64url').toString('utf8'),
    ) as { alg?: string };
    if (header.alg !== 'HS256') return null;

    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    const actualSig = Buffer.from(signatureB64, 'base64url');
    if (
      expectedSig.length !== actualSig.length ||
      !crypto.timingSafeEqual(expectedSig, actualSig)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as WsJwtPayload;
    if (payload.exp && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!payload.sub || !payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  },
})
export class PaymentsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly jwtSecret =
    process.env.JWT_SECRET || 'btl-topic04-jwt-secret';
  private readonly authTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    @InjectRepository(PaymentTransactionEntity)
    private readonly paymentRepo: Repository<PaymentTransactionEntity>,
  ) {}

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.trim().replace(/^Bearer\s+/i, '');
    }
    const headerAuth = client.handshake.headers?.authorization;
    if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
      return headerAuth.slice(7).trim();
    }
    return null;
  }

  private clearAuthTimer(clientId: string) {
    const timer = this.authTimers.get(clientId);
    if (timer) {
      clearTimeout(timer);
      this.authTimers.delete(clientId);
    }
  }

  private joinUserRooms(client: Socket, user: WsJwtPayload) {
    if (user.role === 'STUDENT' && user.studentId) {
      void client.join(`user:${user.studentId}`);
    } else if (user.role === 'STAFF') {
      void client.join('staff:all');
    }
  }

  handleConnection(client: Socket) {
    const token = this.extractToken(client);
    if (token) {
      const user = verifyHs256Jwt(token, this.jwtSecret);
      if (user) {
        client.data.user = user;
        this.joinUserRooms(client, user);
        client.emit('auth:verified', {
          role: user.role,
          studentId: user.studentId,
        });
        return;
      }
      client.emit('auth:error', { message: 'Token WebSocket không hợp lệ.' });
      client.disconnect(true);
      return;
    }

    // Hỏi danh tính client ngay khi khởi tạo kết nối nếu chưa gửi token
    client.emit('auth:who-are-you', {
      message: 'Who are you? Vui lòng gửi token xác thực qua sự kiện auth:identify.',
    });

    const timer = setTimeout(() => {
      if (!client.data.user) {
        client.emit('auth:error', {
          message: 'Hết thời gian xác thực danh tính WebSocket.',
        });
        client.disconnect(true);
      }
      this.authTimers.delete(client.id);
    }, 5000);
    this.authTimers.set(client.id, timer);
  }

  handleDisconnect(client: Socket) {
    this.clearAuthTimer(client.id);
  }

  @SubscribeMessage('auth:identify')
  handleIdentify(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { token?: string },
  ) {
    const rawToken =
      typeof payload?.token === 'string'
        ? payload.token.trim().replace(/^Bearer\s+/i, '')
        : '';
    const user = rawToken ? verifyHs256Jwt(rawToken, this.jwtSecret) : null;

    if (!user) {
      client.emit('auth:error', { message: 'Xác thực danh tính thất bại.' });
      client.disconnect(true);
      return { authenticated: false };
    }

    this.clearAuthTimer(client.id);
    client.data.user = user;
    this.joinUserRooms(client, user);
    client.emit('auth:verified', {
      role: user.role,
      studentId: user.studentId,
    });
    return {
      authenticated: true,
      role: user.role,
      studentId: user.studentId,
    };
  }

  @SubscribeMessage('payment:join')
  async handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { transactionId?: string },
  ) {
    const user = client.data.user as WsJwtPayload | undefined;
    if (!user) {
      client.emit('auth:who-are-you', {
        message: 'Who are you? Vui lòng xác thực trước khi tham gia phòng.',
      });
      return { joined: null, error: 'Unauthorized' };
    }

    if (payload?.transactionId) {
      const existing = await this.paymentRepo.findOne({
        where: { transactionId: payload.transactionId },
      });

      if (
        user.role === 'STUDENT' &&
        (!existing || existing.studentId !== user.studentId)
      ) {
        return { joined: null, error: 'Forbidden' };
      }

      const room = `txn:${payload.transactionId}`;
      void client.join(room);

      if (
        existing &&
        existing.status === 'PENDING' &&
        new Date(existing.expiresAt).getTime() <= Date.now()
      ) {
        existing.status = 'EXPIRED';
        existing.completedAt = new Date().toISOString();
        await this.paymentRepo.save(existing);
      }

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

  emitNotification(
    target: { studentId?: string; toStaff?: boolean },
    payload: {
      id: string;
      title: string;
      message: string;
      type: 'info' | 'success' | 'warning';
      createdAt: string;
    },
  ) {
    if (!this.server) return;
    if (target.studentId) {
      this.server
        .to(`user:${target.studentId.trim().toUpperCase()}`)
        .emit('portal:notification', payload);
    }
    if (target.toStaff) {
      this.server.to('staff:all').emit('portal:notification', payload);
    }
  }
}
