import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PayTuitionDto } from './dto/pay-tuition.dto';
import { TuitionEntity, TuitionStatus } from './entities/tuition.entity';

const STUDENT_ID_REGEX = /^SV\d{3,6}$/;

export interface TuitionResponse {
  studentId: string;
  currency: 'VND';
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

@Injectable()
export class TuitionsService {
  constructor(
    @InjectRepository(TuitionEntity)
    private readonly tuitionRepo: Repository<TuitionEntity>,
  ) {}

  private validateStudentId(rawId: string): string {
    const studentId = rawId.trim().toUpperCase();
    if (!STUDENT_ID_REGEX.test(studentId)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Mã sinh viên không hợp lệ. Định dạng đúng: SVxxx (ví dụ: SV001).',
        studentId: rawId,
      });
    }
    return studentId;
  }

  private formatResponse(studentId: string, rows: TuitionEntity[]): TuitionResponse {
    const items = rows.map((row) => ({
      ...row,
      remainingAmount: Math.max(0, row.amount - row.paidAmount),
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    const paidAmount = items.reduce((sum, item) => sum + item.paidAmount, 0);
    const remainingDebt = items.reduce((sum, item) => sum + item.remainingAmount, 0);

    return {
      studentId,
      currency: 'VND',
      summary: {
        totalAmount,
        paidAmount,
        remainingDebt,
      },
      items,
    };
  }

  async findByStudentId(rawId: string): Promise<TuitionResponse> {
    const studentId = this.validateStudentId(rawId);
    const rows = await this.tuitionRepo.find({
      where: { studentId },
      order: { feeId: 'ASC' },
    });

    if (rows.length === 0) {
      throw new NotFoundException({
        statusCode: 404,
        error: 'Not Found',
        message: `Không tìm thấy dữ liệu học phí cho sinh viên ${studentId}.`,
        studentId,
      });
    }

    return this.formatResponse(studentId, rows);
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
}
