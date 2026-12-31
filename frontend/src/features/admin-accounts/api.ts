import { AxiosError } from 'axios'
import { apiClient } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'

export type ManagedAccountRole = 'HR' | 'MENTOR' | 'THUC_TAP_SINH'
export type ManagedAccountStatus = 'HOAT_DONG' | 'BI_KHOA'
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
  BI_KHOA: 'Đã khóa',
}

export const MANAGED_STATUS_TEXT_CLASS: Record<ManagedAccountStatus, string> = {
  HOAT_DONG: 'font-medium text-teal-700 dark:text-teal-400',
  BI_KHOA: 'font-medium text-destructive',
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
