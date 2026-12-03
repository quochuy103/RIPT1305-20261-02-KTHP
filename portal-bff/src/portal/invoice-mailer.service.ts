import { BadRequestException, Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export interface InvoiceMailPayload {
  recipientEmail: string;
  invoiceNumber: string;
  transactionId: string;
  gatewayRef: string | null;
  studentId: string;
  studentName: string;
  major?: string;
  cohort?: string;
  feeId: string;
  feeTitle: string;
  semester: string;
  amount: number;
  method: string;
  paidAt: string;
}

const formatVnd = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeHtml = (value: string | number | null | undefined): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

@Injectable()
export class InvoiceMailerService {
  async sendInvoiceEmail(payload: InvoiceMailPayload) {
    const recipient = payload.recipientEmail.trim();
    if (!recipient || !EMAIL_REGEX.test(recipient)) {
      throw new BadRequestException('Email người nhận hóa đơn không hợp lệ.');
    }

    const paidTime = new Date(payload.paidAt).toLocaleString('vi-VN');
    const subject = `[UniPortal] Hóa đơn thanh toán học phí ${payload.invoiceNumber}`;
    const text = [
      `HÓA ĐƠN ĐIỆN TỬ THANH TOÁN HỌC PHÍ`,
      `Mã hóa đơn: ${payload.invoiceNumber}`,
      `Sinh viên: ${payload.studentName} (${payload.studentId})`,
      ...(payload.major ? [`Chuyên ngành: ${payload.major} · Khóa: ${payload.cohort || ''}`] : []),
      `Khoản thu: ${payload.feeTitle} (${payload.feeId})`,
      `Học kỳ: ${payload.semester}`,
      `Số tiền: ${formatVnd(payload.amount)}`,
      `Phương thức: ${payload.method}`,
      `Mã giao dịch: ${payload.transactionId}`,
      `Mã tham chiếu: ${payload.gatewayRef || 'N/A'}`,
      `Thời gian thanh toán: ${paidTime}`,
    ].join('\n');

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 12px; padding: 24px; color: #18181b;">
        <h2 style="margin: 0 0 8px;">HÓA ĐƠN ĐIỆN TỬ THANH TOÁN HỌC PHÍ</h2>
        <p style="margin: 0 0 16px; color: #52525b; font-size: 13px;">Mã hóa đơn: <strong>${escapeHtml(payload.invoiceNumber)}</strong></p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #71717a;">Sinh viên</td><td style="padding: 6px 0; text-align: right;"><strong>${escapeHtml(payload.studentName)} (${escapeHtml(payload.studentId)})</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Khoản thu</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(payload.feeTitle)} (${escapeHtml(payload.feeId)})</td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Học kỳ</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(payload.semester)}</td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Phương thức</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(payload.method)}</td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Mã giao dịch</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(payload.transactionId)}</td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Mã tham chiếu</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(payload.gatewayRef || 'N/A')}</td></tr>
          <tr><td style="padding: 6px 0; color: #71717a;">Thời gian</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(paidTime)}</td></tr>
          <tr style="border-top: 1px solid #e4e4e7;"><td style="padding: 12px 0 0; font-weight: bold;">Tổng thanh toán</td><td style="padding: 12px 0 0; text-align: right; font-size: 16px; font-weight: bold; color: #059669;">${escapeHtml(formatVnd(payload.amount))}</td></tr>
        </table>
      </div>
    `;

    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpPort = Number(process.env.SMTP_PORT || 587);

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"UniPortal" <${smtpUser}>`,
        to: recipient,
        subject,
        text,
        html,
      });

      return {
        sent: true,
        mode: 'smtp' as const,
        recipientEmail: recipient,
        message: `Đã gửi hóa đơn ${payload.invoiceNumber} tới email ${recipient}.`,
      };
    }

    console.log(
      `[InvoiceMailer] Simulated email dispatch -> ${recipient} | ${payload.invoiceNumber} (${formatVnd(payload.amount)})`,
    );
    return {
      sent: true,
      mode: 'simulated' as const,
      recipientEmail: recipient,
      message: `Đã tạo và gửi yêu cầu hóa đơn ${payload.invoiceNumber} tới email ${recipient}.`,
    };
  }
}
