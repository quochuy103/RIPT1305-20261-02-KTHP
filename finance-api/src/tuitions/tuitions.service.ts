import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateSemesterDto } from './dto/create-semester.dto';
import { CreateTuitionDto } from './dto/create-tuition.dto';
import { InitPaymentDto } from './dto/init-payment.dto';
import { PayTuitionDto } from './dto/pay-tuition.dto';
import { PaymentTransactionEntity } from './entities/payment-transaction.entity';
import { SemesterEntity } from './entities/semester.entity';
import { TuitionEntity, TuitionStatus } from './entities/tuition.entity';
import { PaymentsGateway } from './payments.gateway';

const STUDENT_ID_REGEX = /^SV\d{3,6}$/;

export interface SemesterSummary {
  semester: string;
  totalAmount: number;
  paidAmount: number;
  remainingDebt: number;
  itemsCount: number;
  paidCount: number;
}

export interface TuitionResponse {
  studentId: string;
  currency: 'VND';
  semesters: string[];
  semesterSummaries: SemesterSummary[];
  summary: {
    totalAmount: number;
    paidAmount: number;
    remainingDebt: number;
  };
  items: Array<
    TuitionEntity & {
      remainingAmount: number;
    }
  >;
}

export interface InvoiceRecord {
  invoiceNumber: string;
  transactionId: string;
  gatewayRef: string | null;
  studentId: string;
  feeId: string;
  feeTitle: string;
  semester: string;
  amount: number;
  method: string;
  transferContent: string;
  paidAt: string;
}

export interface WebhookPayload {
  event: 'payment.succeeded' | 'payment.failed';
  transactionId: string;
  amount: number;
  gatewayRef: string;
  paidAt?: string;
}

@Injectable()
export class TuitionsService {
  private readonly paymentInternalUrl =
    process.env.PAYMENT_INTERNAL_URL || 'http://localhost:3003';
  private readonly webhookSecret =
    process.env.WEBHOOK_SECRET || 'btl-topic04-webhook-secret';

  private getPaymentPublicUrl(): string {
    try {
      const envPath = path.join(process.cwd(), '.env');
      if (fs.existsSync(envPath)) {
        const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
        if (parsed.PAYMENT_PUBLIC_URL?.trim()) {
          return parsed.PAYMENT_PUBLIC_URL.trim().replace(/\/$/, '');
        }
      }
    } catch {
      // ignore read errors and fallback to process.env
    }
    return (process.env.PAYMENT_PUBLIC_URL || 'http://localhost:3003').replace(
      /\/$/,
      '',
    );
  }

  constructor(
    @InjectRepository(TuitionEntity)
    private readonly tuitionRepo: Repository<TuitionEntity>,
    @InjectRepository(PaymentTransactionEntity)
    private readonly paymentRepo: Repository<PaymentTransactionEntity>,
    @InjectRepository(SemesterEntity)
    private readonly semesterRepo: Repository<SemesterEntity>,
    private readonly paymentsGateway: PaymentsGateway,
  ) {}

  private validateStudentId(rawId: string): string {
    const studentId = rawId.trim().toUpperCase();
    if (!STUDENT_ID_REGEX.test(studentId)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message:
          'Mã sinh viên không hợp lệ. Định dạng đúng: SVxxx (ví dụ: SV001).',
        studentId: rawId,
      });
    }
    return studentId;
  }

  private formatResponse(
    studentId: string,
    allRows: TuitionEntity[],
    filteredRows: TuitionEntity[],
  ): TuitionResponse {
    const semesters = Array.from(
      new Set(allRows.map((row) => row.semester).filter(Boolean)),
    ).sort();

    const semesterSummaries: SemesterSummary[] = semesters.map((sem) => {
      const semRows = allRows.filter((row) => row.semester === sem);
      const totalAmount = semRows.reduce((sum, r) => sum + r.amount, 0);
      const paidAmount = semRows.reduce((sum, r) => sum + r.paidAmount, 0);
      const remainingDebt = semRows.reduce(
        (sum, r) => sum + Math.max(0, r.amount - r.paidAmount),
        0,
      );
      const paidCount = semRows.filter((r) => r.status === 'PAID').length;
      return {
        semester: sem,
        totalAmount,
        paidAmount,
        remainingDebt,
        itemsCount: semRows.length,
        paidCount,
      };
    });

    const items = filteredRows.map((row) => ({
      ...row,
      remainingAmount: Math.max(0, row.amount - row.paidAmount),
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    const paidAmount = items.reduce((sum, item) => sum + item.paidAmount, 0);
    const remainingDebt = items.reduce(
      (sum, item) => sum + item.remainingAmount,
      0,
    );

    return {
      studentId,
      currency: 'VND',
      semesters,
      semesterSummaries,
      summary: {
        totalAmount,
        paidAmount,
        remainingDebt,
      },
      items,
    };
  }

  async findAll(filters?: { studentId?: string; status?: string }) {
    const qb = this.tuitionRepo.createQueryBuilder('t');
    if (filters?.studentId?.trim()) {
      qb.andWhere('UPPER(t.studentId) = :studentId', {
        studentId: filters.studentId.trim().toUpperCase(),
      });
    }
    if (filters?.status?.trim()) {
      qb.andWhere('UPPER(t.status) = :status', {
        status: filters.status.trim().toUpperCase(),
      });
    }
    const rows = await qb
      .orderBy('t.studentId', 'ASC')
      .addOrderBy('t.feeId', 'ASC')
      .getMany();

    return rows.map((row) => ({
      ...row,
      remainingAmount: Math.max(0, row.amount - row.paidAmount),
    }));
  }

  async createTuition(dto: CreateTuitionDto): Promise<TuitionEntity> {
    const feeId = `FEE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const entity = this.tuitionRepo.create({
      feeId,
      studentId: dto.studentId,
      semester: dto.semester,
      title: dto.title,
      amount: dto.amount,
      paidAmount: 0,
      dueDate: dto.dueDate,
      status: 'UNPAID',
    });
    try {
      return await this.tuitionRepo.save(entity);
    } catch (err) {
      console.error('createTuition error:', err);
      throw new BadRequestException(
        'Dữ liệu khoản thu không hợp lệ hoặc vượt quá giới hạn cho phép.',
      );
    }
  }

  async findByStudentId(
    rawId: string,
    semester?: string,
  ): Promise<TuitionResponse> {
    const studentId = this.validateStudentId(rawId);
    const allRows = await this.tuitionRepo.find({
      where: { studentId },
      order: { feeId: 'ASC' },
    });

    if (allRows.length === 0) {
      throw new NotFoundException({
        statusCode: 404,
        error: 'Not Found',
        message: `Không tìm thấy dữ liệu học phí cho sinh viên ${studentId}.`,
        studentId,
      });
    }

    const semFilter = semester?.trim();
    const filteredRows =
      semFilter && semFilter.toUpperCase() !== 'ALL'
        ? allRows.filter((row) => row.semester === semFilter)
        : allRows;

    return this.formatResponse(studentId, allRows, filteredRows);
  }

  async pay(rawId: string, dto: PayTuitionDto): Promise<TuitionResponse> {
    const studentId = this.validateStudentId(rawId);
    const item = await this.tuitionRepo.findOne({
      where: { studentId, feeId: dto.feeId },
    });

    if (!item) {
      throw new NotFoundException({
        statusCode: 404,
        error: 'Not Found',
        message: `Không tìm thấy khoản học phí ${dto.feeId} của sinh viên ${studentId}.`,
      });
    }

    const remaining = item.amount - item.paidAmount;
    if (remaining <= 0) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: `Khoản học phí ${dto.feeId} đã được thanh toán đầy đủ.`,
      });
    }

    if (dto.amount > remaining) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: `Số tiền thanh toán (${dto.amount}) vượt quá công nợ còn lại (${remaining}).`,
      });
    }

    item.paidAmount += dto.amount;
    const newStatus: TuitionStatus =
      item.paidAmount >= item.amount ? 'PAID' : 'PARTIAL';
    item.status = newStatus;

    await this.tuitionRepo.save(item);
    return this.findByStudentId(studentId);
  }

  private async generateTransactionId(now: Date): Promise<string> {
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const datePart = `${yy}${mm}${dd}`;

    for (let attempt = 0; attempt < 5; attempt++) {
      const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
      const candidate = `TXN-${datePart}-${rand}`;
      const exists = await this.paymentRepo.exist({
        where: { transactionId: candidate },
      });
      if (!exists) {
        return candidate;
      }
    }
    return `TXN-${datePart}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  async initOneTimePayment(rawId: string, dto: InitPaymentDto) {
    const studentId = this.validateStudentId(rawId);
    const item = await this.tuitionRepo.findOne({
      where: { studentId, feeId: dto.feeId },
    });

    if (!item) {
      throw new NotFoundException(
        `Không tìm thấy khoản học phí ${dto.feeId} của sinh viên ${studentId}.`,
      );
    }

    const remaining = item.amount - item.paidAmount;
    if (remaining <= 0) {
      throw new BadRequestException(
        `Khoản học phí ${dto.feeId} đã được thanh toán đầy đủ.`,
      );
    }

    // Hủy các giao dịch PENDING cũ của cùng khoản thu để đảm bảo chỉ 1 One-Time QR có hiệu lực
    await this.paymentRepo
      .createQueryBuilder()
      .update(PaymentTransactionEntity)
      .set({ status: 'EXPIRED', completedAt: new Date().toISOString() })
      .where('studentId = :studentId AND feeId = :feeId AND status = :status', {
        studentId,
        feeId: item.feeId,
        status: 'PENDING',
      })
      .execute();

    const now = new Date();
    const transactionId = await this.generateTransactionId(now);
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();
    const method = dto.method ?? 'VIETQR';
    const transferContent = `${transactionId} ${studentId} ${item.feeId}`;

    const tx = this.paymentRepo.create({
      transactionId,
      studentId,
      feeId: item.feeId,
      amount: remaining,
      method,
      transferContent,
      status: 'PENDING',
      expiresAt,
      gatewayRef: null,
      createdAt: now.toISOString(),
      completedAt: null,
    });

    try {
      const regRes = await fetch(`${this.paymentInternalUrl}/api/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId,
          studentId,
          feeId: item.feeId,
          title: item.title,
          amount: remaining,
          transferContent,
          expiresAt,
        }),
        signal: AbortSignal.timeout(2500),
      });
      if (!regRes.ok) {
        throw new Error(`HTTP ${regRes.status}`);
      }
    } catch {
      throw new ServiceUnavailableException(
        'Cổng thanh toán (Payment Service) tạm thời không phản hồi.',
      );
    }

    await this.paymentRepo.save(tx);

    return {
      transactionId,
      studentId,
      feeId: item.feeId,
      title: item.title,
      amount: remaining,
      method,
      transferContent,
      status: tx.status,
      expiresAt,
      qrUrl: `${this.getPaymentPublicUrl()}/pay/${transactionId}/submit`,
    };
  }

  async handleWebhook(signature: string | undefined, payload: WebhookPayload) {
    if (!signature) {
      throw new UnauthorizedException('Thiếu chữ ký x-webhook-signature.');
    }

    const expected = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    if (signature !== expected) {
      throw new UnauthorizedException('Chữ ký Webhook không hợp lệ.');
    }

    const tx = await this.paymentRepo.findOne({
      where: { transactionId: payload.transactionId },
    });

    if (!tx) {
      throw new NotFoundException(
        `Không tìm thấy giao dịch ${payload.transactionId}.`,
      );
    }

    // Idempotent: One-Time QR chỉ xử lý đúng 1 lần khi đang PENDING
    if (tx.status !== 'PENDING') {
      return { received: true, duplicate: true, status: tx.status };
    }

    const nowIso = payload.paidAt || new Date().toISOString();

    if (new Date(tx.expiresAt).getTime() <= Date.now()) {
      tx.status = 'EXPIRED';
      tx.completedAt = nowIso;
      await this.paymentRepo.save(tx);
      this.paymentsGateway.emitPaymentUpdated(tx.transactionId, {
        transactionId: tx.transactionId,
        studentId: tx.studentId,
        feeId: tx.feeId,
        status: tx.status,
        amount: tx.amount,
        gatewayRef: null,
        completedAt: tx.completedAt,
      });
      return { received: true, status: 'EXPIRED' };
    }

    if (payload.event === 'payment.succeeded') {
      const tuition = await this.tuitionRepo.findOne({
        where: { studentId: tx.studentId, feeId: tx.feeId },
      });

      if (tuition && tuition.paidAmount >= tuition.amount) {
        tx.status = 'FAILED';
        tx.gatewayRef = payload.gatewayRef;
        tx.completedAt = nowIso;
        await this.paymentRepo.save(tx);
      } else {
        tx.status = 'SUCCESS';
        tx.gatewayRef = payload.gatewayRef;
        tx.completedAt = nowIso;
        await this.paymentRepo.save(tx);

        if (tuition) {
          tuition.paidAmount = Math.min(
            tuition.amount,
            tuition.paidAmount + tx.amount,
          );
          tuition.status =
            tuition.paidAmount >= tuition.amount ? 'PAID' : 'PARTIAL';
          await this.tuitionRepo.save(tuition);
        }
      }
    } else {
      tx.status = 'FAILED';
      tx.gatewayRef = payload.gatewayRef;
      tx.completedAt = nowIso;
      await this.paymentRepo.save(tx);
    }

    this.paymentsGateway.emitPaymentUpdated(tx.transactionId, {
      transactionId: tx.transactionId,
      studentId: tx.studentId,
      feeId: tx.feeId,
      status: tx.status,
      amount: tx.amount,
      gatewayRef: tx.gatewayRef,
      completedAt: tx.completedAt,
    });

    return { received: true, status: tx.status };
  }

  async findPayments(filters?: { studentId?: string; status?: string }) {
    const qb = this.paymentRepo.createQueryBuilder('p');
    if (filters?.studentId?.trim()) {
      qb.andWhere('UPPER(p.studentId) = :studentId', {
        studentId: filters.studentId.trim().toUpperCase(),
      });
    }
    if (filters?.status?.trim()) {
      qb.andWhere('UPPER(p.status) = :status', {
        status: filters.status.trim().toUpperCase(),
      });
    }
    return qb.orderBy('p.createdAt', 'DESC').getMany();
  }

  async getInvoiceByTransactionId(
    transactionId: string,
  ): Promise<InvoiceRecord> {
    const tx = await this.paymentRepo.findOne({ where: { transactionId } });
    if (!tx) {
      throw new NotFoundException(
        `Không tìm thấy giao dịch ${transactionId}.`,
      );
    }

    if (tx.status !== 'SUCCESS') {
      throw new BadRequestException(
        'Chỉ có thể xuất hóa đơn cho giao dịch đã thanh toán thành công.',
      );
    }

    const tuition = await this.tuitionRepo.findOne({
      where: { feeId: tx.feeId },
    });
    const paidAt = tx.completedAt || tx.createdAt;
    const year = new Date(paidAt).getFullYear() || new Date().getFullYear();

    return {
      invoiceNumber: `INV-${year}-${tx.transactionId}`,
      transactionId: tx.transactionId,
      gatewayRef: tx.gatewayRef,
      studentId: tx.studentId,
      feeId: tx.feeId,
      feeTitle: tuition?.title || tx.feeId,
      semester: tuition?.semester || 'N/A',
      amount: tx.amount,
      method: tx.method,
      transferContent: tx.transferContent,
      paidAt,
    };
  }

  async findSemesters(): Promise<SemesterEntity[]> {
    return this.semesterRepo.find({
      order: { academicYear: 'DESC', name: 'ASC' },
    });
  }

  async createSemester(dto: CreateSemesterDto): Promise<SemesterEntity> {
    const existing = await this.semesterRepo
      .createQueryBuilder('s')
      .where('LOWER(s.name) = LOWER(:name)', { name: dto.name })
      .getOne();

    if (existing) {
      throw new ConflictException(`Học kỳ "${dto.name}" đã tồn tại.`);
    }

    const entity = this.semesterRepo.create({
      name: dto.name,
      academicYear: dto.academicYear,
      isActive: 1,
    });
    return this.semesterRepo.save(entity);
  }
}
