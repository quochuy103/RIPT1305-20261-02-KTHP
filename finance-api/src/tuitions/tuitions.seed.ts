import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentTransactionEntity } from './entities/payment-transaction.entity';
import { SemesterEntity } from './entities/semester.entity';
import { TuitionEntity } from './entities/tuition.entity';

const MOCK_SEMESTERS: Array<Omit<SemesterEntity, 'id'>> = [
  { name: 'HK1 2024-2025', academicYear: '2024-2025', isActive: 1 },
  { name: 'HK2 2024-2025', academicYear: '2024-2025', isActive: 1 },
  { name: 'HK1 2025-2026', academicYear: '2025-2026', isActive: 1 },
  { name: 'HK2 2025-2026', academicYear: '2025-2026', isActive: 1 },
];

const MOCK_TUITIONS: TuitionEntity[] = [
  {
    feeId: 'FEE-2026-1',
    studentId: 'SV001',
    semester: 'HK1 2025-2026',
    title: 'Học phí chính quy (18 tín chỉ)',
    amount: 15000000,
    paidAmount: 10000000,
    dueDate: '2026-01-15',
    status: 'PARTIAL',
  },
  {
    feeId: 'FEE-2026-2',
    studentId: 'SV001',
    semester: 'HK1 2025-2026',
    title: 'Bảo hiểm y tế & Lệ phí cơ sở vật chất',
    amount: 1500000,
    paidAmount: 0,
    dueDate: '2026-01-30',
    status: 'UNPAID',
  },
  {
    feeId: 'FEE-2026-3',
    studentId: 'SV002',
    semester: 'HK1 2025-2026',
    title: 'Học phí chính quy (16 tín chỉ)',
    amount: 13500000,
    paidAmount: 13500000,
    dueDate: '2026-01-15',
    status: 'PAID',
  },
  {
    feeId: 'FEE-2026-4',
    studentId: 'SV002',
    semester: 'HK1 2025-2026',
    title: 'Bảo hiểm y tế',
    amount: 850000,
    paidAmount: 850000,
    dueDate: '2026-01-30',
    status: 'PAID',
  },
  {
    feeId: 'FEE-2026-5',
    studentId: 'SV003',
    semester: 'HK1 2025-2026',
    title: 'Học phí chính quy (20 tín chỉ)',
    amount: 16800000,
    paidAmount: 0,
    dueDate: '2026-01-15',
    status: 'UNPAID',
  },
  {
    feeId: 'FEE-2026-6',
    studentId: 'SV004',
    semester: 'HK1 2025-2026',
    title: 'Phí bảo lưu kết quả học tập',
    amount: 1200000,
    paidAmount: 1200000,
    dueDate: '2026-01-10',
    status: 'PAID',
  },
  {
    feeId: 'FEE-2026-7',
    studentId: 'SV005',
    semester: 'HK2 2024-2025',
    title: 'Lệ phí xét tốt nghiệp & cấp bằng',
    amount: 2000000,
    paidAmount: 2000000,
    dueDate: '2025-06-15',
    status: 'PAID',
  },
];

const MOCK_PAYMENTS: PaymentTransactionEntity[] = [
  {
    transactionId: 'TXN-260110-A001',
    studentId: 'SV001',
    feeId: 'FEE-2026-1',
    amount: 10000000,
    method: 'VIETQR',
    transferContent: 'TXN-260110-A001 SV001 FEE-2026-1',
    status: 'SUCCESS',
    expiresAt: '2026-01-10T10:05:00.000Z',
    gatewayRef: 'GW-8A91B2C3',
    createdAt: '2026-01-10T10:00:00.000Z',
    completedAt: '2026-01-10T10:01:12.000Z',
  },
  {
    transactionId: 'TXN-260112-B002',
    studentId: 'SV002',
    feeId: 'FEE-2026-3',
    amount: 13500000,
    method: 'VNPAY',
    transferContent: 'TXN-260112-B002 SV002 FEE-2026-3',
    status: 'SUCCESS',
    expiresAt: '2026-01-12T08:05:00.000Z',
    gatewayRef: 'GW-4F77E110',
    createdAt: '2026-01-12T08:00:00.000Z',
    completedAt: '2026-01-12T08:00:45.000Z',
  },
];

@Injectable()
export class TuitionsSeed implements OnModuleInit {
  constructor(
    @InjectRepository(TuitionEntity)
    private readonly tuitionRepo: Repository<TuitionEntity>,
    @InjectRepository(PaymentTransactionEntity)
    private readonly paymentRepo: Repository<PaymentTransactionEntity>,
    @InjectRepository(SemesterEntity)
    private readonly semesterRepo: Repository<SemesterEntity>,
  ) {}

  async onModuleInit() {
    const semCount = await this.semesterRepo.count();
    if (semCount === 0) {
      await this.semesterRepo.save(MOCK_SEMESTERS);
      console.log(`Seeded ${MOCK_SEMESTERS.length} mock semesters into finance_db`);
    }

    const count = await this.tuitionRepo.count();
    if (count === 0) {
      await this.tuitionRepo.save(MOCK_TUITIONS);
      console.log(`Seeded ${MOCK_TUITIONS.length} mock tuition items into finance.db`);
    }

    const txCount = await this.paymentRepo.count();
    if (txCount === 0) {
      await this.paymentRepo.save(MOCK_PAYMENTS);
      console.log(
        `Seeded ${MOCK_PAYMENTS.length} mock payment transactions into finance.db`,
      );
    }
  }
}
