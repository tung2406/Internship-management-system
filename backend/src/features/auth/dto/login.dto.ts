import { ValidateIf } from 'class-validator'
import { AuthField, CredentialsDto } from './credentials.dto'

export function loginEmailKey(email: string) {
  return email.toLowerCase().normalize('NFC')
}

export class LoginDto extends CredentialsDto {
  @ValidateIf((_, value) => value !== undefined)
  @AuthField('rememberMe')
  rememberMe?: boolean
}
