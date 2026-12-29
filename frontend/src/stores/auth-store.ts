import { create } from 'zustand'
import { getCookie, setCookie, removeCookie } from '@/lib/cookies'

const ACCESS_TOKEN = 'thisisjustarandomstring'

interface AuthUser {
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
    setAccessToken: (accessToken: string, remember?: boolean) => void
    resetAccessToken: () => void
    reset: () => void
  }
}

function getInitialToken(): string {
  const cookieState = getCookie(ACCESS_TOKEN)
  if (!cookieState) return ''
  try {
    const parsed: unknown = JSON.parse(cookieState)
    return typeof parsed === 'string' ? parsed : ''
  } catch {
    removeCookie(ACCESS_TOKEN)
    return ''
  }
}

export const useAuthStore = create<AuthState>()(set => {
  const initToken = getInitialToken()
  return {
    auth: {
      user: null,
      setUser: user =>
        set(state => ({ ...state, auth: { ...state.auth, user } })),
      accessToken: initToken,
      setAccessToken: (accessToken, remember = true) =>
        set(state => {
          setCookie(
            ACCESS_TOKEN,
            JSON.stringify(accessToken),
            remember ? undefined : null
          )
          return { ...state, auth: { ...state.auth, accessToken } }
        }),
      resetAccessToken: () =>
        set(state => {
          removeCookie(ACCESS_TOKEN)
          return { ...state, auth: { ...state.auth, accessToken: '' } }
        }),
      reset: () =>
        set(state => {
          removeCookie(ACCESS_TOKEN)
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: '' },
          }
        }),
    },
  }
})
