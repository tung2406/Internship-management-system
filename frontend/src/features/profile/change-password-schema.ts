import type { z } from 'zod'
import { resetPasswordSchema } from '@/features/auth/reset-password/data/schema'
import { authFields } from '@/features/auth/validation'

export const changePasswordSchema = resetPasswordSchema
  .safeExtend({ currentPassword: authFields.loginPassword })
  .refine(data => data.currentPassword !== data.newPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
    path: ['newPassword'],
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
