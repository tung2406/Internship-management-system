import { z } from 'zod'
import { signInSchema } from '../../sign-in/data/schema'

export const forgotPasswordSchema = signInSchema.pick({ email: true })

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>
