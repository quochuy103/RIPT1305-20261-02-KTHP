import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import type { CourseStatus } from '../entities/learning-record.entity';

export class CreateLearningRecordDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã học phần không được để trống' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  courseCode!: string;

  @IsString()
  @IsNotEmpty({ message: 'Tên học phần không được để trống' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  courseName!: string;

  @IsInt({ message: 'Số tín chỉ phải là số nguyên' })
  @Min(1, { message: 'Số tín chỉ tối thiểu là 1' })
  @Max(15, { message: 'Số tín chỉ tối đa là 15' })
  credits!: number;

  @IsString()
  @IsNotEmpty({ message: 'Học kỳ không được để trống' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  semester!: string;

  @IsOptional()
  @IsNumber({}, { message: 'Điểm phải là số' })
  @Min(0, { message: 'Điểm tối thiểu là 0' })
  @Max(10, { message: 'Điểm tối đa là 10' })
  score?: number | null;

  @IsOptional()
  @IsIn(['PASSED', 'IN_PROGRESS', 'FAILED'])
  status?: CourseStatus;
}
