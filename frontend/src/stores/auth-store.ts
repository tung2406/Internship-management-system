import { create } from 'zustand'
import { getDashboardRole, readSessionUser } from '@/lib/auth-session'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const ACCESS_TOKEN = 'thisisjustarandomstring'

interface AuthUser {
  accountNo: string
  email?: string
  role: string[]
  exp: number
}

interface AuthState {
  auth: {
    user: AuthUser | null
    setUser: (user: AuthUser | null) => void
    accessToken: string
    setAccessToken: (accessToken: string, remember?: boolean) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

function getInitialSession() {
  const cookieState = getCookie(ACCESS_TOKEN)
  if (!cookieState) return null
  try {
    const accessToken: unknown = JSON.parse(cookieState)
    if (typeof accessToken === 'string') {
      const user = readSessionUser(accessToken)
      if (user) return { accessToken, user }
    }
  } catch {
    // Discard malformed cookies as well as expired sessions.
  }
  removeCookie(ACCESS_TOKEN)
  return null
}

export const useAuthStore = create<AuthState>()(set => {
  const session = getInitialSession()
  const reset = () => {
    removeCookie(ACCESS_TOKEN)
    set(state => ({ auth: { ...state.auth, user: null, accessToken: '' } }))
  }

  return {
    auth: {
      user: session?.user ?? null,
      setUser: user => set(state => ({ auth: { ...state.auth, user } })),
      accessToken: session?.accessToken ?? '',
      setAccessToken: (accessToken, remember = true) => {
        setCookie(
          ACCESS_TOKEN,
          JSON.stringify(accessToken),
          remember ? undefined : null
        )
        set(state => ({ auth: { ...state.auth, user: null, accessToken } }))
      },
      resetAccessToken: reset,
      reset,
    },
  }
})

export function useDashboardRole() {
  return useAuthStore(({ auth }) => getDashboardRole(auth.user?.role))
}
