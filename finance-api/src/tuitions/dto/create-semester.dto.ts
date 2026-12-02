import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateSemesterDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Tên học kỳ không được để trống' })
  @MaxLength(50, { message: 'Tên học kỳ tối đa 50 ký tự' })
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Năm học không được để trống (VD: 2025-2026)' })
  @MaxLength(20, { message: 'Năm học tối đa 20 ký tự' })
  academicYear!: string;
}
