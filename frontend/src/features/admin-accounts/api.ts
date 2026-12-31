import { AxiosError } from 'axios'
import { z } from 'zod'
import { authFields } from '@/features/auth/validation'
import { apiClient } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'

export const creatableRoles = ['HR', 'MENTOR', 'THUC_TAP_SINH'] as const
export type ManagedAccountRole = (typeof creatableRoles)[number]
export type ManagedAccountStatus = 'HOAT_DONG' | 'KHOA'
export type AccountSortBy =
  | 'fullName'
  | 'email'
  | 'role'
  | 'status'
  | 'createdAt'

export interface AccountListItem {
  id: number
  fullName: string
  email: string
  identityNumber: string | null
  role: ManagedAccountRole
  status: ManagedAccountStatus
  createdAt: string
}

export interface ListAccountsParams {
  q?: string
  roles?: ManagedAccountRole[]
  statuses?: ManagedAccountStatus[]
  page: number
  pageSize: number
  sortBy?: AccountSortBy
  sortOrder?: 'asc' | 'desc'
}

export interface ListAccountsResponse {
  items: AccountListItem[]
  total: number
  page: number
  pageSize: number
  roleCounts: Record<ManagedAccountRole, number>
  statusCounts: Record<ManagedAccountStatus, number>
}

export const accountsQueryKey = ['accounts'] as const

export const MANAGED_ROLE_LABELS: Record<ManagedAccountRole, string> = {
  HR: 'Nhân sự (HR)',
  MENTOR: 'Mentor',
  THUC_TAP_SINH: 'Thực tập sinh',
}

export const MANAGED_ROLE_TEXT_CLASS: Record<ManagedAccountRole, string> = {
  HR: 'font-medium text-brand-strong',
  MENTOR: 'font-medium text-teal-700 dark:text-teal-400',
  THUC_TAP_SINH: 'font-medium text-foreground',
}

export const MANAGED_STATUS_LABELS: Record<ManagedAccountStatus, string> = {
  HOAT_DONG: 'Đang hoạt động',
  KHOA: 'Đã khóa',
}

export const MANAGED_STATUS_TEXT_CLASS: Record<ManagedAccountStatus, string> = {
  HOAT_DONG: 'font-medium text-teal-700 dark:text-teal-400',
  KHOA: 'font-medium text-destructive',
}

export const createAccountSchema = z.object({
  fullName: authFields.fullName,
  email: authFields.email,
  password: authFields.newPassword,
  role: z.enum(creatableRoles, 'Vui lòng chọn vai trò.'),
  identityNumber: authFields.identityNumber.optional(),
  phoneNumber: authFields.phoneNumber.optional(),
  dateOfBirth: authFields.dateOfBirth.optional(),
  gender: authFields.gender.optional(),
})

export type CreateAccountInput = z.infer<typeof createAccountSchema>

export async function createAccount(input: CreateAccountInput) {
  return (await apiClient.post<{ message: string }>('/accounts', input)).data
}

export async function listAccounts(
  params: ListAccountsParams
): Promise<ListAccountsResponse> {
  const query = new URLSearchParams()
  const trimmedQ = params.q?.trim()
  if (trimmedQ) query.set('q', trimmedQ)
  params.roles?.forEach(role => query.append('roles', role))
  params.statuses?.forEach(status => query.append('statuses', status))
  query.set('page', String(params.page))
  query.set('pageSize', String(params.pageSize))
  if (params.sortBy) query.set('sortBy', params.sortBy)
  if (params.sortOrder) query.set('sortOrder', params.sortOrder)

  const { data } = await apiClient.get<ListAccountsResponse>(
    `/accounts?${query.toString()}`
  )
  return data
}

export function accountError(error: unknown): string {
  if (error instanceof AxiosError) {
    const message: unknown = error.response?.data?.message
    if (
      Array.isArray(message) &&
      message.every(item => typeof item === 'string')
    ) {
      return message.join(' ')
    }
  }
  return getServerErrorMessage(error)
}
