import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { PaymentService, type PaymentSession } from './payment.service';

const formatVnd = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    amount,
  );

const escapeHtml = (value: string | number | null | undefined): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

@Controller()
export class PaymentController {
  private readonly internalSecret =
    process.env.PAYMENT_INTERNAL_SECRET || 'btl-topic04-internal-secret';

  constructor(private readonly paymentService: PaymentService) {}

  @Get('health')
  health() {
    return { service: 'payment-service', status: 'UP' };
  }

  @Post('api/sessions')
  registerSession(
    @Headers('x-internal-secret') secret: string | undefined,
    @Body() body: Omit<PaymentSession, 'status'>,
  ) {
    if (secret !== this.internalSecret) {
      throw new UnauthorizedException('Thiếu hoặc sai x-internal-secret.');
    }
    if (!body?.transactionId || !body?.studentId || !body?.feeId || !body?.amount) {
      throw new BadRequestException('Thiếu thông tin phiên thanh toán.');
    }
    return this.paymentService.registerSession(body);
  }

  @Get('pay/:transactionId/submit')
  @Header('Content-Type', 'text/html; charset=utf-8')
  redirectSubmitToCheckout(
    @Param('transactionId') transactionId: string,
  ): string {
    const safeId = encodeURIComponent(transactionId);
    return `<!DOCTYPE html><html lang="vi"><head><meta http-equiv="refresh" content="0;url=/pay/${safeId}" /></head><body><script>window.location.replace('/pay/${safeId}');</script></body></html>`;
  }

  @Post('pay/:transactionId/submit')
  submit(
    @Param('transactionId') transactionId: string,
    @Body() body: { outcome?: 'SUCCESS' | 'FAILED' },
  ) {
    const outcome = body.outcome === 'FAILED' ? 'FAILED' : 'SUCCESS';
    return this.paymentService.submitPayment(transactionId, outcome);
  }

  @Get('pay/:transactionId')
  @Header('Content-Type', 'text/html; charset=utf-8')
  renderCheckoutPage(@Param('transactionId') transactionId: string): string {
    try {
      const session = this.paymentService.getSession(transactionId);
      const isPending = session.status === 'PENDING';

      return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cổng Thanh Toán Học Phí</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f1f5f9; margin: 0; padding: 16px; color: #0f172a; }
    .card { max-width: 420px; margin: 24px auto; background: #fff; border-radius: 16px; padding: 24px; box-shadow: 0 10px 25px rgba(15,23,42,0.08); }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: ${isPending ? '#dbeafe' : '#e2e8f0'}; color: ${isPending ? '#1d4ed8' : '#334155'}; }
    h1 { font-size: 20px; margin: 12px 0 4px; }
    .amount { font-size: 28px; font-weight: 800; color: #059669; margin: 16px 0; }
    .row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .label { color: #64748b; }
    .val { font-weight: 600; text-align: right; word-break: break-word; }
    .actions { margin-top: 20px; display: flex; flex-direction: column; gap: 10px; }
    button { width: 100%; padding: 14px; border: 0; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; }
    .btn-pay { background: #2563eb; color: #fff; }
    .btn-fail { background: #fee2e2; color: #b91c1c; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .msg { margin-top: 16px; padding: 12px; border-radius: 10px; font-size: 14px; font-weight: 500; text-align: center; }
    .ok { background: #dcfce7; color: #166534; }
    .err { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">One-Time QR · ${escapeHtml(session.status)}</span>
    <h1>Xác nhận thanh toán học phí</h1>
    <div class="amount">${escapeHtml(formatVnd(session.amount))}</div>
    <div class="row"><span class="label">Mã sinh viên</span><span class="val">${escapeHtml(session.studentId)}</span></div>
    <div class="row"><span class="label">Khoản thu</span><span class="val">${escapeHtml(session.title)}</span></div>
    <div class="row"><span class="label">Nội dung CK</span><span class="val">${escapeHtml(session.transferContent)}</span></div>
    <div class="row"><span class="label">Mã giao dịch</span><span class="val">${escapeHtml(session.transactionId)}</span></div>

    <div id="result"></div>
    ${
      isPending
        ? `<div class="actions" id="actions">
             <button class="btn-pay" onclick="submitPay('SUCCESS')">Xác nhận thanh toán</button>
             <button class="btn-fail" onclick="submitPay('FAILED')">Giả lập thanh toán thất bại</button>
           </div>`
        : `<div class="msg ${session.status === 'SUCCESS' ? 'ok' : 'err'}">
             Giao dịch đã ở trạng thái: ${escapeHtml(session.status)}. Mã QR chỉ sử dụng 1 lần.
           </div>`
    }
  </div>
  <script>
    async function submitPay(outcome) {
      const btns = document.querySelectorAll('button');
      btns.forEach(b => b.disabled = true);
      const resBox = document.getElementById('result');
      try {
        const res = await fetch('/pay/${encodeURIComponent(session.transactionId)}/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ outcome })
        });
        const data = await res.json();
        if (!res.ok || (outcome === 'SUCCESS' && !data.ok)) {
          throw new Error(data.message || 'Không thể hoàn tất thanh toán.');
        }
        document.getElementById('actions').style.display = 'none';
        resBox.className = 'msg ' + (outcome === 'SUCCESS' ? 'ok' : 'err');
        resBox.textContent = outcome === 'SUCCESS'
          ? 'Thanh toán thành công! Mã tham chiếu: ' + data.gatewayRef + '. Màn hình Portal sẽ tự động cập nhật.'
          : 'Giao dịch thất bại. Màn hình Portal đã được thông báo.';
      } catch (e) {
        resBox.className = 'msg err';
        resBox.textContent = e.message;
        btns.forEach(b => b.disabled = false);
      }
    }
  </script>
</body>
</html>`;
    } catch {
      return `<!DOCTYPE html><html lang="vi"><body style="font-family:sans-serif;padding:32px;text-align:center;"><h2>Không tìm thấy giao dịch hoặc liên kết đã hết hạn</h2></body></html>`;
    }
  }
}
