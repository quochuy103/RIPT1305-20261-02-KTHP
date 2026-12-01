import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TuitionEntity } from './entities/tuition.entity';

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

@Injectable()
export class TuitionsSeed implements OnModuleInit {
  constructor(
    @InjectRepository(TuitionEntity)
    private readonly tuitionRepo: Repository<TuitionEntity>,
  ) {}

  async onModuleInit() {
    const count = await this.tuitionRepo.count();
    if (count === 0) {
      await this.tuitionRepo.save(MOCK_TUITIONS);
      console.log(`Seeded ${MOCK_TUITIONS.length} mock tuition items into finance.db`);
    }
  }
}
