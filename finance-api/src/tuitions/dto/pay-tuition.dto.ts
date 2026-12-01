import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class PayTuitionDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Mã khoản học phí (feeId) không được để trống' })
  feeId!: string;

  @IsInt({ message: 'Số tiền thanh toán phải là số nguyên (VND)' })
  @Min(1000, { message: 'Số tiền thanh toán tối thiểu là 1.000 VND' })
  amount!: number;
}
