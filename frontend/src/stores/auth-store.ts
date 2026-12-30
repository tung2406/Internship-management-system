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
    rememberMe: boolean
    setAccessToken: (accessToken: string, remember?: boolean) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

function getInitialSession() {
  const cookieState = getCookie(ACCESS_TOKEN)
  if (!cookieState) return null
  try {
    const saved = JSON.parse(decodeURIComponent(cookieState))
    const accessToken = typeof saved === 'string' ? saved : saved?.accessToken
    if (typeof accessToken === 'string' && accessToken) {
      // An expired access token can be renewed before the router starts.
      return {
        accessToken,
        rememberMe: saved.rememberMe === true,
        user: readSessionUser(accessToken),
      }
    }
  } catch {
    // Discard malformed cookies.
  }
  removeCookie(ACCESS_TOKEN)
  return null
}

export const useAuthStore = create<AuthState>()(set => {
  const session = getInitialSession()
  const reset = () => {
    removeCookie(ACCESS_TOKEN)
    set(state => ({
      auth: { ...state.auth, user: null, accessToken: '', rememberMe: false },
    }))
  }

  return {
    auth: {
      user: session?.user ?? null,
      setUser: user => set(state => ({ auth: { ...state.auth, user } })),
      accessToken: session?.accessToken ?? '',
      rememberMe: session?.rememberMe ?? false,
      setAccessToken: (accessToken, remember = true) => {
        setCookie(
          ACCESS_TOKEN,
          encodeURIComponent(
            JSON.stringify({ accessToken, rememberMe: remember })
          ),
          remember ? undefined : null
        )
        set(state => ({
          auth: {
            ...state.auth,
            user: null,
            accessToken,
            rememberMe: remember,
          },
        }))
      },
      resetAccessToken: reset,
      reset,
    },
  }
})

export function useDashboardRole() {
  return useAuthStore(({ auth }) => getDashboardRole(auth.user?.role))
}
