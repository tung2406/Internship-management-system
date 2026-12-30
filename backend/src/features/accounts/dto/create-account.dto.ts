// Dùng lại các trường đăng ký chung và chỉ cho phép chọn ba vai trò được hỗ trợ.
import { IsIn } from 'class-validator'
import { RegisterDto } from '../../auth/dto/register.dto'

const CREATABLE_ROLES = ['HR', 'MENTOR', 'THUC_TAP_SINH'] as const

export class CreateAccountDto extends RegisterDto {
  @IsIn(CREATABLE_ROLES)
  role!: (typeof CREATABLE_ROLES)[number]
}
