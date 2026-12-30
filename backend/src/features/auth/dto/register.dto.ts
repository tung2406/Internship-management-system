import { AuthField, EmailDto } from './credentials.dto'

export class RegisterDto extends EmailDto {
  @AuthField('newPassword')
  password!: string

  @AuthField('fullName')
  fullName!: string

  @AuthField('phoneNumber')
  phoneNumber!: string

  @AuthField('dateOfBirth')
  dateOfBirth!: string

  @AuthField('gender')
  gender!: 'NAM' | 'NU' | 'KHAC'

  @AuthField('identityNumber')
  identityNumber!: string
}
