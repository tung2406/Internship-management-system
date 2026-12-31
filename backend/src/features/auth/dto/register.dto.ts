import { Transform } from 'class-transformer'
import { IsDateString, IsIn, IsOptional, Matches } from 'class-validator'
import { ACCOUNT_TEXT, CredentialsDto, readText } from './credentials.dto'

export class RegisterDto extends CredentialsDto {
  @Transform(({ value }) => readText(value)?.trim())
  @Matches(ACCOUNT_TEXT, { message: 'Họ tên phải có từ 1 đến 150 ký tự.' })
  fullName!: string

  @IsOptional()
  @Matches(/^[0-9]{10,11}$/, { message: 'Số điện thoại phải có 10-11 chữ số.' })
  phoneNumber?: string

  @IsOptional()
  @Matches(/^[1-9]\d{3}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true }, { message: 'Ngày sinh không hợp lệ.' })
  dateOfBirth?: string

  @IsOptional()
  @IsIn(['NAM', 'NU', 'KHAC'])
  gender?: 'NAM' | 'NU' | 'KHAC'

  @IsOptional()
  @Matches(/^[0-9]{12}$/, { message: 'Số căn cước phải có 12 chữ số.' })
  identityNumber?: string
}
