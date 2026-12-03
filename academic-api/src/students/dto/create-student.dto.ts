import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import type { AcademicStatus } from '../entities/student.entity';

export class CreateStudentDto {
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
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  fullName!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @Matches(/^[^@\s]+@ptit\.stu\.edu\.vn$/i, {
    message:
      'Email sinh viên phải đúng chuẩn ...@ptit.stu.edu.vn (VD: an.n.v.sv001@ptit.stu.edu.vn)',
  })
  email!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Ngành học không được để trống' })
  major!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Lớp hành chính không được để trống' })
  className!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Khóa học không được để trống' })
  cohort!: string;

  @IsNumber({}, { message: 'GPA phải là số' })
  @Min(0, { message: 'GPA tối thiểu là 0.0' })
  @Max(4, { message: 'GPA tối đa là 4.0' })
  gpa!: number;

  @IsOptional()
  @IsIn(['ACTIVE', 'RESERVED', 'GRADUATED'], {
    message: 'academicStatus phải là ACTIVE, RESERVED hoặc GRADUATED',
  })
  academicStatus?: AcademicStatus;
}
