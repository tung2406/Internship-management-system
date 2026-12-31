import { z } from 'zod'
import { authFields } from '../../validation'

export const verifyOtpSchema = z.object({
  code: authFields.otpCode,
})

export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>
