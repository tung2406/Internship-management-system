import { z } from 'zod'
import { authFields, confirmPassword } from '../../validation'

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
