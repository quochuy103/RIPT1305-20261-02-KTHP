import { Transform } from 'class-transformer';
import { IsString, Matches, MinLength } from 'class-validator';

export const PTIT_EMAIL_REGEX = /^[^@\s]+@ptit\.stu\.edu\.vn$/i;

export class LoginDto {
  @IsString()
  @Matches(PTIT_EMAIL_REGEX, {
    message: 'Email đăng nhập phải đúng chuẩn ...@ptit.stu.edu.vn',
  })
  email!: string;

  @IsString()
  @MinLength(1, { message: 'Vui lòng nhập mật khẩu.' })
  password!: string;
}

export class ChangePasswordDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Vui lòng nhập mật khẩu hiện tại.' })
  oldPassword!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(6, { message: 'Mật khẩu mới tối thiểu 6 ký tự.' })
  newPassword!: string;
}
