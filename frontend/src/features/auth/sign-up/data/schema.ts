import { z } from 'zod'
import { signInSchema } from '../../sign-in/data/schema'

export const signUpSchema = signInSchema
  .pick({ email: true, password: true })
  .extend({
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu.'),
    hoTen: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập họ tên.')
      .max(150, 'Họ tên không được vượt quá 150 ký tự.'),
    soDienThoai: z
      .string()
      .trim()
      .regex(/^[0-9]{10,11}$/, 'Số điện thoại phải có 10-11 chữ số.')
      .optional()
      .or(z.literal('')),
    ngaySinh: z.iso.date('Ngày sinh không hợp lệ.').optional().or(z.literal('')),
    gioiTinh: z.enum(['NAM', 'NU', 'KHAC']).optional(),
    soCanCuoc: z
      .string()
      .trim()
      .regex(/^[0-9]{12}$/, 'Số căn cước phải có 12 chữ số.')
      .optional()
      .or(z.literal('')),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp.',
    path: ['confirmPassword'],
  })

export type SignUpFormValues = z.infer<typeof signUpSchema>
