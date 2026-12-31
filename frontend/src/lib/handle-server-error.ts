import { AxiosError } from 'axios'
import { toast } from 'sonner'

export function getServerErrorMessage(
  error: unknown,
  fallback: string = 'Đã xảy ra lỗi. Vui lòng thử lại.'
): string {
  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    Number(error.status) === 204
  ) {
    return 'Không có dữ liệu trả về.'
  }

  if (error instanceof AxiosError) {
    if (!error.response) {
      return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.'
    }

    const data = error.response.data as
      { title?: unknown; message?: unknown } | undefined
    if (typeof data?.title === 'string' && data.title.length > 0) {
      return data.title
    }
    if (typeof data?.message === 'string' && data.message.length > 0) {
      return data.message
    }
    // NestJS ValidationPipe returns one message per failed validation.
    if (
      Array.isArray(data?.message) &&
      data.message.length > 0 &&
      data.message.every(item => typeof item === 'string')
    ) {
      return data.message.join(' ')
    }
  }

  return fallback
}

export function isServerOrNetworkError(error: unknown): boolean {
  if (error instanceof AxiosError) {
    return !error.response || error.response.status >= 500
  }
  return true
}

export function handleServerError(error: unknown) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log(error)
  }

  toast.error(getServerErrorMessage(error))
}
