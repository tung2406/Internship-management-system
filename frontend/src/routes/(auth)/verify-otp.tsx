import { useState } from 'react'
import { createFileRoute, Navigate, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { ResetPassword } from '@/features/auth/reset-password'
import { getSafeRedirectPath } from '@/features/auth/utils'
import { authFields } from '@/features/auth/validation'
import { VerifyOtp } from '@/features/auth/verify-otp'
import { useAuthStore } from '@/stores/auth-store'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/(auth)/verify-otp')({
  validateSearch: searchSchema,
  beforeLoad: ({ search, location }) => {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      throw redirect({ href: getSafeRedirectPath(search.redirect) })
    }
    const { otp, resetVerified } = location.state
    if (otp ? !authFields.otpPurpose.safeParse(otp.purpose).success : !resetVerified) {
      throw redirect({ to: '/sign-in', search, replace: true })
    }
    return { otp }
  },
  component: function VerifyOtpRoute() {
    const [resetToken, setResetToken] = useState('')
    const { otp } = Route.useRouteContext()
    const { redirect: redirectTo } = Route.useSearch()
    const navigate = Route.useNavigate()
    if (resetToken) {
      return <ResetPassword token={resetToken} redirectTo={redirectTo} />
    }
    if (!otp) {
      return (
        <Navigate
          to='/forgot-password'
          search={{ redirect: redirectTo }}
          state={{ resetVerified: true }}
          replace
        />
      )
    }
    function onReset(token: string) {
      setResetToken(token)
      // Replace the consumed challenge. Only the current page keeps the token.
      navigate({
        to: '/verify-otp',
        search: { redirect: redirectTo },
        state: { resetVerified: true },
        replace: true,
      })
    }
    return <VerifyOtp {...otp} redirectTo={redirectTo} onReset={onReset} />
  },
})
