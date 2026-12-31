import { z } from 'zod'
import { authFields, confirmPassword, NEW_PASSWORD_MIN } from '../../validation'

const encoder = new TextEncoder()

// Frontend siết chặt hơn backend: mọi mật khẩu pass được ở đây chắc chắn pass API.
export const PASSWORD_REQUIREMENTS = [
  {
    label: `Ít nhất ${NEW_PASSWORD_MIN} ký tự`,
    test: (p: string) => Array.from(p).length >= NEW_PASSWORD_MIN,
  },
  { label: 'Có ít nhất 1 chữ hoa (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Có ít nhất 1 chữ thường (a–z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Có ít nhất 1 chữ số (0–9)', test: (p: string) => /[0-9]/.test(p) },
  {
    label: 'Có ít nhất 1 ký tự đặc biệt (!@#$...)',
    test: (p: string) => /[^A-Za-z0-9]/.test(p),
  },
  {
    label: 'Tối đa 72 byte (UTF-8)',
    test: (p: string) => encoder.encode(p).length <= 72,
  },
]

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
