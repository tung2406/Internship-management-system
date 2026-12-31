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
      | { title?: unknown; message?: unknown }
      | undefined
    if (typeof data?.title === 'string' && data.title.length > 0) {
      return data.title
    }
    if (typeof data?.message === 'string' && data.message.length > 0) {
      return data.message
    }
  }

  return fallback
}

export function handleServerError(error: unknown) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log(error)
  }

  toast.error(getServerErrorMessage(error))
}

export function getServerErrorMessage(error: unknown, defaultMessage: string = 'Có lỗi xảy ra. Vui lòng thử lại sau.'): string {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message.length > 0) {
      return message
    }
  }
  return defaultMessage
}
