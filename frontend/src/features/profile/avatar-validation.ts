import { z } from 'zod'

const extensions: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
}

export const avatarAccept = Object.keys(extensions).join(',')

export const avatarFileSchema = z
  .file()
  .min(1, 'Tệp ảnh trống. Vui lòng chọn ảnh khác.')
  .max(2 * 1024 * 1024, 'Dung lượng ảnh không được vượt quá 2 MB.')
  .refine(file => {
    const extension = file.name.split('.').pop()?.toLowerCase()
    return (
      extension &&
      file.name.includes('.') &&
      extensions[file.type]?.includes(extension)
    )
  }, 'Vui lòng chọn ảnh JPG, PNG hoặc WebP có đuôi tệp đúng định dạng.')

export function validAvatarDimensions(width: number, height: number) {
  return width >= 128 && height >= 128 && width <= 2048 && height <= 2048
}
