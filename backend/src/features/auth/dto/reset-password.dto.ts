import { AuthField } from './credentials.dto'

export class ResetPasswordDto {
  @AuthField('resetToken')
  token!: string

  @AuthField('newPassword')
  newPassword!: string
}
