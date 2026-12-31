import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { SignIn } from '@/features/auth/sign-in'
import { getSafeRedirectPath } from '@/features/auth/utils'
import { useAuthStore } from '@/stores/auth-store'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/sign-in')({
  validateSearch: searchSchema,
  beforeLoad: ({ search }) => {
    const redirectTo = getSafeRedirectPath(search.redirect, '/dashboard')
    if (useAuthStore.getState().auth.accessToken) {
      throw redirect({ href: redirectTo })
    }
    return { redirectTo }
  },
  component: function SignInRoute() {
    const { redirectTo } = Route.useRouteContext()
    return <SignIn redirectTo={redirectTo} />
  },
})
