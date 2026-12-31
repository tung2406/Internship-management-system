import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { SignUp } from '@/features/auth/sign-up'
import { getSafeRedirectPath } from '@/features/auth/utils'
import { useAuthStore } from '@/stores/auth-store'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/sign-up')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      throw redirect({ href: getSafeRedirectPath(search.redirect) })
    }
  },
  component: SignUpRoute,
})

function SignUpRoute() {
  const { redirect: redirectTo } = Route.useSearch()
  return <SignUp redirectTo={redirectTo} />
}
