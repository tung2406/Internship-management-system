import { create } from 'zustand'
import { getDashboardRole, readSessionId } from '@/lib/auth-session'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const SESSION_HINT = 'ims_session'
const LEGACY_TOKEN = 'thisisjustarandomstring'

export interface AuthUser {
  accountNo: string
  email: string
  role: string[]
  exp: number
}

interface AuthState {
  auth: {
    user: AuthUser | null
    setUser: (user: AuthUser | null) => void
    accessToken: string
    sessionId: string
    rememberMe: boolean
    setAccessToken: (accessToken: string, remember?: boolean) => void
    syncSessionHint: (sessionId: string, rememberMe: boolean) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

// The hint identifies the expected session across tabs. Only the HttpOnly
// refresh cookie can authenticate a reload. No bearer token is persisted.
function saveSessionHint(sessionId: string, rememberMe: boolean) {
  setCookie(
    SESSION_HINT,
    encodeURIComponent(JSON.stringify({ sessionId, rememberMe })),
    rememberMe ? undefined : null
  )
}

function getSessionHint() {
  const cookieState = getCookie(SESSION_HINT)
  if (!cookieState) return null
  try {
    const saved = JSON.parse(decodeURIComponent(cookieState))
    if (typeof saved?.sessionId === 'string' && saved.sessionId) {
      return {
        sessionId: saved.sessionId,
        rememberMe: saved.rememberMe === true,
      }
    }
  } catch {
    // Discard malformed cookies.
  }
  removeCookie(SESSION_HINT)
  return null
}

function migrateLegacyCookie() {
  const legacy = getCookie(LEGACY_TOKEN)
  if (!legacy) return
  removeCookie(LEGACY_TOKEN)
  if (getSessionHint()) return
  try {
    const saved = JSON.parse(decodeURIComponent(legacy))
    const token = typeof saved === 'string' ? saved : saved?.accessToken
    const sid = typeof token === 'string' ? readSessionId(token) : ''
    if (sid) saveSessionHint(sid, saved.rememberMe === true)
  } catch {
    // Invalid legacy cookies are already removed.
  }
}

export const useAuthStore = create<AuthState>()((set, get) => {
  migrateLegacyCookie()
  const session = getSessionHint()
  const reset = () => {
    // A different tab may have replaced the shared cookie with a new session.
    const saved = getSessionHint()
    if (saved && saved.sessionId === get().auth.sessionId) {
      removeCookie(SESSION_HINT)
    }
    set(state => ({
      auth: {
        ...state.auth,
        user: null,
        accessToken: '',
        sessionId: '',
        rememberMe: false,
      },
    }))
  }

  return {
    auth: {
      user: null,
      setUser: user => set(state => ({ auth: { ...state.auth, user } })),
      accessToken: '',
      sessionId: session?.sessionId ?? '',
      rememberMe: session?.rememberMe ?? false,
      syncSessionHint: (sessionId, rememberMe) => {
        // Ignore responses that arrived after logout or a new sign-in.
        const { auth } = get()
        if (!sessionId || auth.sessionId !== sessionId) return
        saveSessionHint(sessionId, rememberMe)
        set({ auth: { ...auth, rememberMe } })
      },
      setAccessToken: (accessToken, remember = true) => {
        const sessionId = readSessionId(accessToken)
        if (sessionId) saveSessionHint(sessionId, remember)
        set(state => ({
          auth: {
            ...state.auth,
            user: null,
            accessToken,
            sessionId,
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
