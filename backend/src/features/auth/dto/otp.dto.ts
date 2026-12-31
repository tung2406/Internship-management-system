import type { z } from 'zod'
import type { authFields } from '../../../shared/auth-validation'
import { AuthField, EmailDto } from './credentials.dto'

export type OtpPurpose = z.infer<typeof authFields.otpPurpose>

export class ResendOtpDto extends EmailDto {
  @AuthField('otpPurpose')
  purpose!: OtpPurpose

  @AuthField('otpRequestId')
  requestId!: string
}

export class VerifyOtpDto extends ResendOtpDto {
  @AuthField('otpCode')
  code!: string
}
