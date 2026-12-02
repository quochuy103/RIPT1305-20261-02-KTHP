import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import type { PaymentMethod } from '../entities/payment-transaction.entity';

export class InitPaymentDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Mã khoản học phí (feeId) không được để trống' })
  feeId!: string;

  @IsOptional()
  @IsIn(['VIETQR', 'VNPAY', 'MOMO'])
  method?: PaymentMethod;
}
