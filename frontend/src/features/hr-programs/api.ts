import { AxiosError } from 'axios'
import { apiClient } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'

export type ProgramStatus = 'NHAP' | 'TIEP_NHAN' | 'BAT_DAU' | 'DA_KET_THUC'
export type CreateProgramStatus = 'NHAP' | 'TIEP_NHAN'

export interface InternshipProgramItem {
  id: number
  code: string
  name: string
  departmentId: number
  departmentName: string
  studentCapacity: number
  enrolledCount: number
  pendingCount: number
  description: string | null
  status: ProgramStatus
  startDate: string | null
  endDate: string | null
}

export interface ListInternshipProgramsParams {
  q?: string
  statuses?: ProgramStatus[]
  departmentIds?: number[]
  page: number
  pageSize: number
}

export interface ListInternshipProgramsResponse {
  items: InternshipProgramItem[]
  total: number
  page: number
  pageSize: number
}

export interface CreateInternshipProgramInput {
  code: string
  departmentId: number
  name: string
  studentCapacity: number
  startDate: string
  endDate: string
  status: CreateProgramStatus
  description?: string | null
}

export const internshipProgramsQueryKey = ['internship-programs'] as const

export const PROGRAM_STATUS_LABELS: Record<ProgramStatus, string> = {
  NHAP: 'Bản nháp',
  TIEP_NHAN: 'Tiếp nhận',
  BAT_DAU: 'Đã bắt đầu',
  DA_KET_THUC: 'Đã kết thúc',
}

export const PROGRAM_STATUS_BADGE_CLASS: Record<ProgramStatus, string> = {
  NHAP: 'border-amber-300 bg-amber-100/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  TIEP_NHAN:
    'border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200',
  BAT_DAU:
    'border-brand/30 bg-brand/10 text-brand-strong dark:border-brand/40 dark:bg-brand/20',
  DA_KET_THUC:
    'border-neutral-300 bg-neutral-300/40 text-foreground dark:border-neutral-700 dark:bg-neutral-800',
}

export function canDeleteProgram(status: ProgramStatus): boolean {
  return status === 'NHAP' || status === 'TIEP_NHAN'
}

export async function listInternshipPrograms(
  params: ListInternshipProgramsParams
): Promise<ListInternshipProgramsResponse> {
  const query = new URLSearchParams()
  const trimmedQ = params.q?.trim()
  if (trimmedQ) query.set('q', trimmedQ)
  params.statuses?.forEach(status => query.append('statuses', status))
  params.departmentIds?.forEach(id => query.append('departmentIds', String(id)))
  query.set('page', String(params.page))
  query.set('pageSize', String(params.pageSize))

  const { data } = await apiClient.get<ListInternshipProgramsResponse>(
    `/internship-programs?${query.toString()}`
  )
  return data
}

export async function createInternshipProgram(
  input: CreateInternshipProgramInput
) {
  const { data } = await apiClient.post<InternshipProgramItem>(
    '/internship-programs',
    input
  )
  return data
}

export async function deleteInternshipProgram(id: number): Promise<void> {
  await apiClient.delete(`/internship-programs/${id}`)
}

export function programError(error: unknown): string {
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

export function extractProgramFieldErrors(
  error: unknown
): Record<string, string> {
  if (!(error instanceof AxiosError)) return {}
  const errors = error.response?.data?.errors
  if (!errors || typeof errors !== 'object') return {}
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(errors)) {
    if (typeof value === 'string') result[key] = value
  }
  return result
}
