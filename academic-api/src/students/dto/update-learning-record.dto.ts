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

export class UpdateLearningRecordDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Tên học phần không được để trống' })
  courseName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(15)
  credits?: number;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Học kỳ không được để trống' })
  semester?: string;

  @IsOptional()
  @IsNumber({}, { message: 'Điểm phải là số' })
  @Min(0, { message: 'Điểm tối thiểu là 0' })
  @Max(10, { message: 'Điểm tối đa là 10' })
  score?: number | null;

  @IsOptional()
  @IsIn(['PASSED', 'IN_PROGRESS', 'FAILED'])
  status?: CourseStatus;
}
