import { IsIn, IsOptional } from 'class-validator'
import { AuthField } from '../../auth/dto/credentials.dto'
import { NewAccountDto } from '../../auth/dto/register.dto'

const CREATABLE_ROLES = ['HR', 'MENTOR', 'THUC_TAP_SINH'] as const

// Admin có thể tạo tài khoản trước khi có đủ thông tin cá nhân.
export class CreateAccountDto extends NewAccountDto {
  @IsIn(CREATABLE_ROLES, { message: 'Vai trò phải là HR, MENTOR hoặc THUC_TAP_SINH.' })
  role!: (typeof CREATABLE_ROLES)[number]

  @IsOptional()
  @AuthField('phoneNumber')
  phoneNumber?: string

  @IsOptional()
  @AuthField('dateOfBirth')
  dateOfBirth?: string

  @IsOptional()
  @AuthField('gender')
  gender?: 'NAM' | 'NU' | 'KHAC'

  @IsOptional()
  @AuthField('identityNumber')
  identityNumber?: string
}
