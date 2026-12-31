import { redirect } from '@tanstack/react-router'
import type { OtpChallenge, OtpRequest } from '@/lib/api-client'
import { type DashboardRole, getDashboardRole } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'

export function requireAuth(href: string, ...roles: DashboardRole[]) {
  const { accessToken, user } = useAuthStore.getState().auth
  if (!accessToken) {
    throw redirect({
      to: '/sign-in',
      search: { redirect: href },
      replace: true,
    })
  }
  if (roles.length) {
    const role = getDashboardRole(user?.role)
    if (!role || !roles.includes(role)) throw redirect({ to: '/dashboard' })
  }
}

/**
 * Validates that a redirect target is a safe internal relative path.
 * Blocks protocol-relative URLs (//evil.com), backslash variants (/\evil.com),
 * external origins, and self-redirect loops back to /sign-in.
 */
export function getSafeRedirectPath(
  redirectTo?: string,
  fallback: string = '/'
): string {
  if (!redirectTo) return fallback
  const trimmed = redirectTo.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /^\/sign-in(?=[/?#]|$)/.test(trimmed)
  ) {
    return fallback
  }
  return trimmed
}

declare module '@tanstack/react-router' {
  interface HistoryState {
    resetVerified?: boolean
    otp?: OtpRequest & {
      rememberMe: boolean
      resendAt: number
      expiresIn: number
    }
  }
}

export function otpPage(
  challenge: Pick<
    OtpChallenge,
    'requestId' | 'purpose' | 'resendAfter' | 'expiresIn'
  >,
  email: string,
  redirect?: string,
  rememberMe = false
) {
  const { requestId, purpose, resendAfter, expiresIn } = challenge
  return {
    to: '/verify-otp' as const,
    search: { redirect },
    state: {
      otp: {
        email,
        requestId,
        purpose,
        rememberMe,
        expiresIn,
        resendAt: Date.now() + resendAfter * 1000,
      },
    },
    replace: true,
  }
}
