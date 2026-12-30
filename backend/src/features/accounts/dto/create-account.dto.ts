import { IsIn } from 'class-validator'
import { RegisterDto } from '../../auth/dto/register.dto'

const CREATABLE_ROLES = ['HR', 'MENTOR', 'THUC_TAP_SINH'] as const

export class CreateAccountDto extends RegisterDto {
  @IsIn(CREATABLE_ROLES)
  role!: (typeof CREATABLE_ROLES)[number]
}
