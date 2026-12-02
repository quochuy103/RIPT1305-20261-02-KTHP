import { IsInt, IsNotEmpty, IsString, Matches, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateTuitionDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Mã sinh viên không được để trống' })
  @Matches(/^SV\d{3,6}$/, {
    message: 'Mã sinh viên phải theo định dạng SVxxx (ví dụ: SV001)',
  })
  studentId!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Học kỳ không được để trống' })
  semester!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Tên khoản thu không được để trống' })
  title!: string;

  @IsInt({ message: 'Số tiền phải là số nguyên (VND)' })
  @Min(1000, { message: 'Số tiền tối thiểu là 1.000 VND' })
  amount!: number;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Hạn đóng không được để trống' })
  dueDate!: string;
}
