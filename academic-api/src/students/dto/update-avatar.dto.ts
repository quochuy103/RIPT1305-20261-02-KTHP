import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAvatarDto {
  @IsOptional()
  @IsString({ message: 'Đường dẫn ảnh đại diện phải là chuỗi hợp lệ.' })
  @MaxLength(2_000_000, { message: 'Dữ liệu ảnh đại diện quá lớn.' })
  avatarUrl?: string | null;
}
