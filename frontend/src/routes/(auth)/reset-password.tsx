import { createFileRoute, useLocation } from '@tanstack/react-router'
import { ResetPassword } from '@/features/auth/reset-password'

export const Route = createFileRoute('/(auth)/reset-password')({
  component: function ResetPasswordRoute() {
    const hash = useLocation({ select: location => location.hash })
    const token = new URLSearchParams(hash).get('token') ?? ''
    return <ResetPassword key={token} token={token} />
  },
})
