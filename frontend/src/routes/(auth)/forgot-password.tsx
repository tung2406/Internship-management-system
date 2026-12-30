import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { ForgotPassword } from '@/features/auth/forgot-password'
import { getSafeRedirectPath } from '@/features/auth/utils'
import { useAuthStore } from '@/stores/auth-store'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/forgot-password')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      throw redirect({ href: getSafeRedirectPath(search.redirect) })
    }
  },
  component: ForgotPasswordRoute,
})

function ForgotPasswordRoute() {
  const { redirect: redirectTo } = Route.useSearch()
  return <ForgotPassword redirectTo={redirectTo} />
}
