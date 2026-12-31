import { z } from 'zod'
import { authFields, confirmPassword } from '../../validation'

export const resetPasswordSchema = z
  .object({
    newPassword: authFields.newPassword,
    confirmPassword,
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
