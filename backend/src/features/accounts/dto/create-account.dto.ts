import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator'
import { GioiTinh } from '../entities/tai-khoan.entity'

export class CreateAccountDto {
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @MaxLength(150)
  email!: string

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  @MaxLength(100)
  mat_khau!: string

  @IsString()
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  @MaxLength(150)
  ho_ten!: string

  @IsOptional()
  @IsString()
  @MaxLength(15)
  so_dien_thoai?: string

  @IsOptional()
  @IsDateString({}, { message: 'Ngày sinh phải có định dạng YYYY-MM-DD' })
  ngay_sinh?: string

  @IsOptional()
  @IsEnum(GioiTinh, { message: 'Giới tính chỉ nhận NAM, NU hoặc KHAC' })
  gioi_tinh?: GioiTinh

  @IsOptional()
  @IsString()
  @MaxLength(20)
  so_can_cuoc?: string

  @IsInt({ message: 'id_vai_tro phải là số nguyên' })
  id_vai_tro!: number
}