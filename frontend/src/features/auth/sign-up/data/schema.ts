import { z } from 'zod'
import { authFields, confirmPassword } from '../../validation'
import { PASSWORD_REQUIREMENTS } from '../../password-requirements'

export { PASSWORD_REQUIREMENTS }

const accountSchema = z
  .object({
    email: authFields.email,
    password: authFields.newPassword,
    confirmPassword,
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  })
  .superRefine((data, ctx) => {
    for (const rule of PASSWORD_REQUIREMENTS) {
      if (!rule.test(data.password)) {
        ctx.addIssue({ code: 'custom', message: rule.label, path: ['password'] })
      }
    }
  })

const profileSchema = z.object({
  hoTen: authFields.fullName,
  soDienThoai: authFields.phoneNumber,
  ngaySinh: authFields.dateOfBirth,
  gioiTinh: authFields.gender,
  soCanCuoc: authFields.identityNumber,
})

// Check password confirmation even before the second step has been filled in.
export const signUpSchema = accountSchema.and(profileSchema)

export type SignUpFormValues = z.infer<typeof signUpSchema>
