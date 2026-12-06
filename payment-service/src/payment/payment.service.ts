import * as crypto from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

export interface PaymentSession {
  transactionId: string;
  studentId: string;
  feeId: string;
  title: string;
  amount: number;
  transferContent: string;
  expiresAt: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
}

@Injectable()
export class PaymentService {
  private readonly sessions = new Map<string, PaymentSession>();
  private readonly financeWebhookUrl =
    process.env.FINANCE_WEBHOOK_URL ||
    'http://localhost:3002/api/payments/webhook';
  private readonly webhookSecret =
    process.env.WEBHOOK_SECRET || 'btl-topic04-webhook-secret';

  registerSession(session: Omit<PaymentSession, 'status'>): PaymentSession {
    const entry: PaymentSession = { ...session, status: 'PENDING' };
    this.sessions.set(session.transactionId, entry);
    return entry;
  }

  getSession(transactionId: string): PaymentSession {
    const session = this.sessions.get(transactionId);
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên thanh toán hoặc liên kết không hợp lệ.');
    }
    if (
      session.status === 'PENDING' &&
      new Date(session.expiresAt).getTime() <= Date.now()
    ) {
      session.status = 'EXPIRED';
    }
    return session;
  }

  async submitPayment(
    transactionId: string,
    outcome: 'SUCCESS' | 'FAILED',
  ): Promise<{ ok: boolean; status: string; gatewayRef: string }> {
    const session = this.getSession(transactionId);

    if (session.status !== 'PENDING') {
      throw new BadRequestException(
        `Giao dịch này đã ở trạng thái ${session.status} (One-Time QR chỉ sử dụng 1 lần).`,
      );
    }

    const gatewayRef = `GW-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const payload = {
      event: outcome === 'SUCCESS' ? 'payment.succeeded' : 'payment.failed',
      transactionId: session.transactionId,
      amount: session.amount,
      gatewayRef,
      paidAt: new Date().toISOString(),
    };

    const rawBody = JSON.stringify(payload);
    const signature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(rawBody)
      .digest('hex');

    const response = await fetch(this.financeWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-signature': signature,
      },
      body: rawBody,
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new BadRequestException(
        `Không thể gửi Webhook về Finance API: ${response.status} ${errText}`,
      );
    }

    const resData = (await response.json().catch(() => null)) as {
      duplicate?: boolean;
      status?: PaymentSession['status'];
    } | null;

    if (resData?.duplicate && resData.status && resData.status !== outcome) {
      session.status = resData.status;
      throw new BadRequestException(
        `Giao dịch này đã ở trạng thái ${resData.status} (One-Time QR không còn hiệu lực).`,
      );
    }

    const finalStatus = resData?.status ?? outcome;
    session.status = finalStatus;
    if (finalStatus === 'EXPIRED') {
      throw new BadRequestException(
        'Mã QR đã hết hạn, vui lòng tạo mã thanh toán mới.',
      );
    }
    return { ok: finalStatus === 'SUCCESS', status: finalStatus, gatewayRef };
  }
}
