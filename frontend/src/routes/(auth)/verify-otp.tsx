import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { VerifyOtp } from '@/features/auth/verify-otp'
import { getSafeRedirectPath } from '@/features/auth/utils'
import { useAuthStore } from '@/stores/auth-store'

const searchSchema = z.object({
  email: z.string().email(),
  purpose: z.enum(['register', 'forgot-password']),
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/verify-otp')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      throw redirect({ href: getSafeRedirectPath(search.redirect) })
    }
  },
  component: VerifyOtpRoute,
})

function VerifyOtpRoute() {
  const { email, purpose, redirect: redirectTo } = Route.useSearch()
  return <VerifyOtp email={email} purpose={purpose} redirectTo={redirectTo} />
}
