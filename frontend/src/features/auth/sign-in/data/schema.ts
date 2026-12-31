import { z } from 'zod'

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email.')
    .max(150, 'Email không được vượt quá 150 ký tự.')
    .pipe(z.email('Email không đúng định dạng.')),
  password: z
    .string()
    .min(1, 'Vui lòng nhập mật khẩu.')
    .refine(
      value => Array.from(value).length >= 6,
      'Mật khẩu phải có ít nhất 6 ký tự.'
    )
    .refine(
      value => new TextEncoder().encode(value).length <= 72,
      'Mật khẩu không được vượt quá 72 byte.'
    ),
  rememberMe: z.boolean(),
})

export type SignInFormValues = z.infer<typeof signInSchema>
