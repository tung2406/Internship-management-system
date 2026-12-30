import { z } from 'zod'

export const signUpSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập email.')
      .pipe(z.email('Email không đúng định dạng.')),
    password: z
      .string()
      .min(1, 'Vui lòng nhập mật khẩu.')
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
      .regex(/[A-Z]/, 'Mật khẩu phải có ít nhất 1 chữ hoa.')
      .regex(/[a-z]/, 'Mật khẩu phải có ít nhất 1 chữ thường.')
      .regex(/[0-9]/, 'Mật khẩu phải có ít nhất 1 số.'),
    confirmPassword: z
      .string()
      .min(1, 'Vui lòng xác nhận mật khẩu.'),
    hoTen: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập họ tên.'),
    soDienThoai: z
      .string()
      .trim()
      .regex(/^[0-9]{10,11}$/, 'Số điện thoại phải có 10-11 chữ số.')
      .optional()
      .or(z.literal('')),
    ngaySinh: z
      .string()
      .optional()
      .or(z.literal('')),
    gioiTinh: z
      .enum(['NAM', 'NU', 'KHAC'])
      .optional(),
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
