import { z } from 'zod'

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email.')
    .pipe(z.email('Email không đúng định dạng.')),
})

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
