import axios, { type InternalAxiosRequestConfig } from 'axios'
import { type AuthUser, useAuthStore } from '@/stores/auth-store'
import { readSessionId, readSessionUser, sameSession } from './auth-session'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
// Public auth requests and session changes must never trigger the retry interceptor.
const authClient = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 10000,
})

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(config => {
  const token = useAuthStore.getState().auth.accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export interface RegisterPayload {
  email: string
  password: string
  fullName: string
  phoneNumber: string
  dateOfBirth: string
  gender: 'NAM' | 'NU' | 'KHAC'
  identityNumber: string
}

export async function registerApi(payload: RegisterPayload) {
  const res = await authClient.post<OtpChallenge>(
    '/auth/register',
    payload
  )
  return res.data
}

export async function forgotPasswordApi(payload: { email: string }) {
  const res = await authClient.post<OtpChallenge>(
    '/auth/forgot-password',
    payload
  )
  return res.data
}

export async function resetPasswordApi(payload: {
  token: string
  newPassword: string
}) {
  const res = await authClient.post<{ message: string }>(
    '/auth/reset-password',
    payload
  )
  return res.data
}

export async function changePasswordApi(payload: {
  currentPassword: string
  newPassword: string
}) {
  const { sessionId, syncSessionHint } = useAuthStore.getState().auth
  const { data } = await apiClient.post<{
    message: string
    rememberMe?: boolean
  }>('/auth/change-password', payload, { timeout: 10000, withCredentials: true })
  // A different login in another tab can replace both cookies. The server
  // restores the HttpOnly cookie and signals when to update the matching hint.
  if (data.rememberMe !== undefined) syncSessionHint(sessionId, data.rememberMe)
  return { message: data.message }
}

export type OtpPurpose = 'register' | 'login' | 'forgot-password'

export interface OtpChallenge {
  otpRequired: true
  message: string
  purpose: OtpPurpose
  requestId: string
  expiresIn: number
  resendAfter: number
}

export interface OtpRequest {
  email: string
  purpose: OtpPurpose
  requestId: string
}

export async function sendOtpApi(payload: OtpRequest) {
  const res = await authClient.post<OtpChallenge>('/auth/otp/send', payload)
  return res.data
}

export async function verifyOtpApi(payload: OtpRequest & { code: string }) {
  const res = await authClient.post<
    LoginResponse | { message: string } | { token: string; expiresIn: number }
  >('/auth/otp/verify', payload)
  return res.data
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export async function loginApi(payload: LoginPayload) {
  const res = await authClient.post<LoginResponse | OtpChallenge>('/auth/login', payload)
  return res.data
}

export async function logoutApi() {
  const auth = useAuthStore.getState().auth
  auth.reset()
  await authClient.post('/auth/logout', undefined, {
    headers: auth.accessToken
      ? { Authorization: `Bearer ${auth.accessToken}` }
      : undefined,
  })
}

function requireLogin() {
  // A rejected request belongs to this tab. The shared cookie may belong to another.
  useAuthStore.getState().auth.reset()
  // Preserve public routes and the password reset link in the URL fragment.
  if (
    /^\/(sign-in|sign-up|forgot-password|reset-password|verify-otp)\/?$/.test(
      window.location.pathname
    )
  )
    return
  window.location.replace('/sign-in')
}

function sessionRejected(error: unknown) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined
  return status === 401 || status === 403
}

let refreshTokenPromise: Promise<void> | null = null

function requestRefresh() {
  const send = () => authClient.post<LoginResponse>('/auth/refresh-token')
  // Tabs share the rotating cookie. Let the previous tab receive its new cookie first.
  return navigator.locks
    ? navigator.locks.request('auth-refresh', send)
    : send()
}

function refreshTokenApi() {
  if (!refreshTokenPromise) {
    const auth = useAuthStore.getState().auth
    refreshTokenPromise = requestRefresh()
      .then(({ data }) => {
        // Ignore a late response after logout or a switch to another account.
        const current = useAuthStore.getState().auth
        if (
          current.accessToken !== auth.accessToken ||
          current.sessionId !== auth.sessionId
        )
          return
        if (
          !auth.sessionId ||
          auth.sessionId !== readSessionId(data.accessToken)
        ) {
          requireLogin()
          throw new Error('Phiên đăng nhập đã thay đổi.')
        }
        auth.setAccessToken(data.accessToken, auth.rememberMe)
        auth.setUser(data.user)
      })
      .finally(() => {
        refreshTokenPromise = null
      })
  }
  return refreshTokenPromise
}

export async function restoreSession() {
  const auth = useAuthStore.getState().auth
  if (!auth.sessionId) return true

  try {
    if (readSessionUser(auth.accessToken)) {
      const { data } = await apiClient.get<AuthUser>('/auth/me', {
        timeout: 10000,
      })
      if (useAuthStore.getState().auth.accessToken === auth.accessToken) {
        auth.setUser(data)
      }
    } else {
      await refreshTokenApi()
    }
  } catch (error) {
    const current = useAuthStore.getState().auth
    if (
      current.accessToken !== auth.accessToken ||
      current.sessionId !== auth.sessionId
    )
      return true
    if (!sessionRejected(error)) return false
    auth.reset()
  }
  return true
}

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean }

apiClient.interceptors.response.use(
  response => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) throw error
    const request: RetriableRequest = error.config
    const auth = useAuthStore.getState().auth
    const originalToken = String(request.headers.Authorization ?? '').replace(
      /^Bearer /i,
      ''
    )
    if (!originalToken || !auth.accessToken) throw error

    const { status, data } = error.response ?? {}
    if (status === 401 && originalToken === auth.accessToken) {
      requireLogin()
      throw error
    }
    if (
      status !== 410 ||
      data?.code !== 'ACCESS_TOKEN_EXPIRED' ||
      request._retry
    ) {
      throw error
    }

    request._retry = true
    if (originalToken === auth.accessToken) {
      try {
        await refreshTokenApi()
      } catch (refreshError) {
        if (
          sessionRejected(refreshError) &&
          useAuthStore.getState().auth.accessToken === originalToken
        ) {
          requireLogin()
        }
        throw refreshError
      }
    }
    // A late 410 may arrive after another request already renewed the token.
    if (!sameSession(originalToken, useAuthStore.getState().auth.accessToken))
      throw error
    return apiClient(request)
  }
)
