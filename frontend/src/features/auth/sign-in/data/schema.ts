import { z } from 'zod'
import { authFields } from '../../validation'

export const signInSchema = z.object({
  email: authFields.email,
  password: authFields.loginPassword,
  rememberMe: authFields.rememberMe,
})

export type SignInFormValues = z.infer<typeof signInSchema>
