import { BadRequestException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common'
import sharp from 'sharp'
import { extname } from 'node:path'

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024
const FORMATS: Record<string, { extensions: string[]; mime: string }> = {
  jpeg: { extensions: ['.jpg', '.jpeg'], mime: 'image/jpeg' },
  png: { extensions: ['.png'], mime: 'image/png' },
  webp: { extensions: ['.webp'], mime: 'image/webp' },
}

function isAnimatedPng(buffer: Buffer) {
  if (buffer.subarray(1, 4).toString() !== 'PNG') return false
  for (let offset = 8; offset + 12 <= buffer.length;) {
    const length = buffer.readUInt32BE(offset)
    if (buffer.toString('ascii', offset + 4, offset + 8) === 'acTL') return true
    offset += 12 + length
  }
  return false
}

export async function processAvatar(file: Express.Multer.File | undefined): Promise<Buffer> {
  if (!file?.buffer?.length) throw new BadRequestException('Vui lòng gửi một ảnh ở trường avatar.')
  if (file.buffer.length > MAX_AVATAR_BYTES) throw new PayloadTooLargeException('Ảnh tối đa 2 MiB.')
  // Chặn SVG trước khi chuyển nội dung cho bộ giải mã ảnh.
  const signature = file.buffer.subarray(0, 12)
  const raster = signature.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
    signature.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP')
  if (!raster) throw new UnsupportedMediaTypeException('Chỉ hỗ trợ JPEG, PNG và WebP.')
  try {
    const image = sharp(file.buffer, { limitInputPixels: 2048 * 2048, failOn: 'warning' })
    const metadata = await image.metadata()
    const format = metadata.format && FORMATS[metadata.format]
    if (!format || !format.extensions.includes(extname(file.originalname).toLowerCase()) ||
        file.mimetype !== format.mime) {
      throw new UnsupportedMediaTypeException('Định dạng ảnh không khớp nội dung tệp.')
    }
    if ((metadata.pages ?? 1) > 1 || isAnimatedPng(file.buffer)) {
      throw new BadRequestException('Không hỗ trợ ảnh động.')
    }
    if (!metadata.width || !metadata.height ||
        metadata.width < 128 || metadata.height < 128 ||
        metadata.width > 2048 || metadata.height > 2048) {
      throw new BadRequestException('Mỗi chiều ảnh phải từ 128 đến 2048 px.')
    }
    return await image.autoOrient()
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 }).toBuffer()
  } catch (error) {
    if (error instanceof BadRequestException || error instanceof UnsupportedMediaTypeException) throw error
    throw new BadRequestException('Ảnh hỏng hoặc vượt giới hạn pixel.')
  }
}
