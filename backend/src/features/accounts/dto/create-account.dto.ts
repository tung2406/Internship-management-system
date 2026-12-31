import { IsIn, IsOptional } from 'class-validator'
import { AuthField } from '../../auth/dto/credentials.dto'
import { NewAccountDto } from '../../auth/dto/register.dto'
import { MANAGED_ROLES, type ManagedRole } from '../account-roles'

// Admin có thể tạo tài khoản trước khi có đủ thông tin cá nhân.
export class CreateAccountDto extends NewAccountDto {
  @IsIn(MANAGED_ROLES, { message: 'Vai trò phải là HR, MENTOR hoặc THUC_TAP_SINH.' })
  role!: ManagedRole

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
