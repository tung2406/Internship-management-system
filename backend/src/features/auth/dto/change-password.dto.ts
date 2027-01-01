import { AuthField } from './credentials.dto'

export class ChangePasswordDto {
  @AuthField('loginPassword')
  currentPassword!: string

  @AuthField('newPassword')
  newPassword!: string
}
