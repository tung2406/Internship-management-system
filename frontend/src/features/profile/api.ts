import {
  mutationOptions,
  onlineManager,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { apiClient, changePasswordApi } from '@/lib/api-client'
import type { DashboardRole } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'

export const changePasswordMutation = mutationOptions({
  // A password change needs a fresh submit. Never queue credentials for reconnect.
  networkMode: 'always',
  retry: false,
  gcTime: 0,
  mutationFn: (input: Parameters<typeof changePasswordApi>[0]) => {
    if (!onlineManager.isOnline() || navigator.onLine === false) {
      throw new AxiosError('Offline', AxiosError.ERR_NETWORK)
    }
    return changePasswordApi(input)
  },
})

export type ProfileGender = 'NAM' | 'NU' | 'KHAC'

export type ProfileNamedRef = {
  id: number
  code: string
  name: string
}

export type ProfileInternInfo = {
  studentCode: string
  university: ProfileNamedRef
  major: ProfileNamedRef
}

export type ProfileInternship = {
  id: number
  status: string
  program: {
    id: number
    code: string
    name: string
    status: string
    startDate: string | null
    endDate: string | null
  }
  mentor: {
    id: number
    employeeCode: string | null
    fullName: string | null
  } | null
}

export type ProfileMentorInfo = {
  employeeCode: string
  title: string | null
  specialty: string | null
  internCapacity: number
  department: ProfileNamedRef
}

export type ProfileResponse = {
  accountNo: string
  hasAvatar: boolean
  fullName: string
  email: string
  phoneNumber: string | null
  dateOfBirth: string | null
  gender: ProfileGender | null
  identityNumber: string | null
  role: string[]
  intern?: ProfileInternInfo | null
  internships?: ProfileInternship[]
  mentor?: ProfileMentorInfo | null
}

export const profileQueryKey = ['profile', 'me'] as const
const avatarPath = '/profile/me/avatar'

export async function getMyProfile(): Promise<ProfileResponse> {
  const { data } = await apiClient.get<ProfileResponse>('/profile/me')
  return data
}

export function useMyProfile() {
  const accessToken = useAuthStore(s => s.auth.accessToken)
  const accountNo = useAuthStore(s => s.auth.user?.accountNo)

  return useQuery({
    queryKey: [...profileQueryKey, accountNo ?? 'anonymous'],
    queryFn: getMyProfile,
    enabled: Boolean(accessToken),
    staleTime: 60_000,
  })
}

export async function getMyAvatar(signal?: AbortSignal): Promise<Blob> {
  const { data } = await apiClient.get<ArrayBuffer>(avatarPath, {
    signal,
    responseType: 'arraybuffer',
    // The shared auth interceptor needs the JSON error code to renew expired tokens.
    transformResponse: (body, headers) => {
      if (
        body instanceof ArrayBuffer &&
        String(headers['content-type']).includes('application/json')
      ) {
        return JSON.parse(new TextDecoder().decode(body))
      }
      return body
    },
  })
  return new Blob([data], { type: 'image/webp' })
}

export function useMyAvatar(profile?: ProfileResponse) {
  return useQuery({
    queryKey: [...profileQueryKey, profile?.accountNo, 'avatar'],
    queryFn: ({ signal }) => getMyAvatar(signal),
    enabled: Boolean(profile?.hasAvatar),
    staleTime: 60_000,
    retry: false,
  })
}

export async function uploadMyAvatar(file: File) {
  const form = new FormData()
  form.append('avatar', file)
  const { data } = await apiClient.post<{ hasAvatar: true }>(avatarPath, form, {
    headers: { 'Content-Type': undefined },
    timeout: 30_000,
  })
  return data
}

export function useUploadMyAvatar(accountNo: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: uploadMyAvatar,
    onSuccess: async ({ hasAvatar }) => {
      const queryKey = [...profileQueryKey, accountNo]
      await client.cancelQueries({ queryKey })
      client.setQueryData<ProfileResponse>(queryKey, profile =>
        profile ? { ...profile, hasAvatar } : profile
      )
      void client.invalidateQueries({ queryKey })
    },
  })
}

export const ROLE_LABELS: Record<DashboardRole, string> = {
  intern: 'Thực tập sinh (Intern)',
  mentor: 'Mentor',
  hr: 'Nhân sự (HR)',
  admin: 'Quản trị hệ thống (Admin)',
}

const GENDER_LABELS: Record<ProfileGender, string> = {
  NAM: 'Nam',
  NU: 'Nữ',
  KHAC: 'Khác',
}

export function formatGenderLabel(gender: ProfileGender | null): string {
  if (!gender) return 'Chưa cập nhật'
  return GENDER_LABELS[gender] ?? 'Chưa cập nhật'
}

export function formatProfileDate(value: string | null): string {
  if (!value) return 'Chưa cập nhật'
  const parts = value.split('-')
  if (parts.length !== 3) return value
  const [year, month, day] = parts
  return `${day}/${month}/${year}`
}

export function formatProfilePeriod(
  startDate: string | null,
  endDate: string | null
): string {
  if (!startDate && !endDate) return 'Chưa cập nhật'
  return `${formatProfileDate(startDate)} – ${formatProfileDate(endDate)}`
}

export function getProfileInitials(
  fullName: string | null | undefined
): string {
  if (!fullName) return 'U'
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  return parts
    .slice(-2)
    .map(p => p[0]?.toUpperCase() ?? '')
    .join('')
}

const INTERNSHIP_STATUS_LABELS: Record<string, string> = {
  CHO_DUYET: 'Chờ duyệt',
  DA_DUYET: 'Đã duyệt',
  TU_CHOI: 'Từ chối',
  DANG_THUC_TAP: 'Đang thực tập',
  HOAN_THANH: 'Hoàn thành',
  DA_RUT: 'Đã rút',
  CHUA_MO: 'Chưa mở',
  DANG_MO: 'Đang mở',
  DA_DONG: 'Đã đóng',
  KET_THUC: 'Kết thúc',
}

export function formatStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Chưa cập nhật'
  return INTERNSHIP_STATUS_LABELS[status] ?? status
}
