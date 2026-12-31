import { z } from 'zod'
import { authFields, confirmPassword } from '../../validation'
import { PASSWORD_REQUIREMENTS } from '../../password-requirements'

export const resetPasswordSchema = z
  .object({
    newPassword: authFields.newPassword,
    confirmPassword,
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  })
  .superRefine((data, ctx) => {
    for (const rule of PASSWORD_REQUIREMENTS) {
      if (!rule.test(data.newPassword)) {
        ctx.addIssue({
          code: 'custom',
          message: rule.label,
          path: ['newPassword'],
        })
      }
    }
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
