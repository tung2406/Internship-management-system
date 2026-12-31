import { AuthField, EmailDto } from './credentials.dto'

export type OtpPurpose = 'register' | 'forgot-password'

export class SendOtpDto extends EmailDto {
  @AuthField('otpPurpose')
  purpose!: OtpPurpose
}

export class VerifyOtpDto extends SendOtpDto {
  @AuthField('otpCode')
  code!: string
}
