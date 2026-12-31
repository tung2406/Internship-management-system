import { z } from 'zod'

export const verifyOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'Mã OTP phải gồm 6 chữ số.'),
})

export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>
