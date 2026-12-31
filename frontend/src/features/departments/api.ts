import { AxiosError } from 'axios'
import { apiClient } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'

export type Department = {
  id: number
  code: string
  name: string
  description: string | null
}
export type DepartmentInput = Omit<Department, 'id'>
export const departmentQueryKey = ['departments'] as const

export async function listDepartments(
  q: string,
  page: number,
  pageSize: number
) {
  const { data } = await apiClient.get<{
    items: Department[]
    total: number
    page: number
    pageSize: number
  }>('/departments', { params: { q: q || undefined, page, pageSize } })
  return data
}

export async function listDepartmentOptions() {
  const { items: first, total, pageSize } = await listDepartments('', 1, 100)
  const items = [...first]
  for (let page = 2; page <= Math.ceil(total / pageSize); page++) {
    const next = await listDepartments('', page, pageSize)
    items.push(...next.items)
  }
  return items
}

export async function saveDepartment(input: DepartmentInput, id?: number) {
  if (id !== undefined)
    return (await apiClient.patch<Department>(`/departments/${id}`, input)).data
  return (await apiClient.post<Department>('/departments', input)).data
}

export async function deleteDepartment(id: number) {
  await apiClient.delete(`/departments/${id}`)
}

export function departmentError(error: unknown) {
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
