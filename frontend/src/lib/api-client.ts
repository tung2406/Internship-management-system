import axios, { type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/stores/auth-store'
import { sameSession } from './auth-session'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
// Login, refresh and logout must never trigger the retry interceptor.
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

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
}

export interface LoginResponse {
  accessToken: string
  user: {
    accountNo: string
    email: string
    role: string[]
    exp: number
  }
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
  const res = await authClient.post<LoginResponse>('/auth/login', payload)
  return res.data
}

export async function logoutApi() {
  const auth = useAuthStore.getState().auth
  auth.reset()
  await authClient.delete('/auth/logout', {
    headers: { Authorization: `Bearer ${auth.accessToken}` },
  })
}

async function requireLogin() {
  try {
    await logoutApi()
  } catch {
    // The server may reject an expired session. Local credentials are already cleared.
  }
  window.location.replace('/sign-in')
}

let refreshTokenPromise: Promise<void> | null = null

function refreshTokenApi() {
  if (!refreshTokenPromise) {
    const auth = useAuthStore.getState().auth
    refreshTokenPromise = authClient
      .put<LoginResponse>('/auth/refresh_token')
      .then(({ data }) => {
        // Ignore a late response after logout or a switch to another account.
        if (useAuthStore.getState().auth.accessToken !== auth.accessToken)
          return
        if (!sameSession(auth.accessToken, data.accessToken)) {
          auth.reset()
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
  if (auth.accessToken && !auth.user) {
    try {
      await refreshTokenApi()
    } catch {
      auth.reset()
    }
  }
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
      await requireLogin()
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
        const status = axios.isAxiosError(refreshError)
          ? refreshError.response?.status
          : undefined
        if (
          (status === 401 || status === 403) &&
          useAuthStore.getState().auth.accessToken === originalToken
        ) {
          await requireLogin()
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
