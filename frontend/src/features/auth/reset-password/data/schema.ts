import { z } from 'zod'
import { signInSchema } from '../../sign-in/data/schema'

export const resetPasswordSchema = z
  .object({
    newPassword: signInSchema.shape.password,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu.'),
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  })

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
