import { Injectable, InternalServerErrorException, Logger, NotFoundException, StreamableFile } from '@nestjs/common'
import { StorageService, type StorageTarget } from '../../../shared/storage/storage.service'
import { AccountsRepository } from '../accounts.repository'
import { processAvatar } from './avatar-image'

const AVATAR_STORAGE: StorageTarget = {
  folder: 'avatars',
  extension: 'webp',
  directoryEnv: 'AVATAR_STORAGE_DIR',
}

@Injectable()
export class AvatarService {
  private readonly logger = new Logger(AvatarService.name)
  constructor(private readonly accounts: AccountsRepository, private readonly storage: StorageService) {}

  private async cleanup(name: string) {
    try { await this.storage.remove(AVATAR_STORAGE, name) } catch {
      this.logger.error(`Không dọn được ảnh ${name}. Cần đối soát tệp không còn sử dụng.`)
    }
  }

  async replaceMine(accountId: number, file: Express.Multer.File | undefined) {
    const buffer = await processAvatar(file)
    let name: string
    try { name = await this.storage.write(AVATAR_STORAGE, buffer) } catch {
      throw new InternalServerErrorException('Không lưu được ảnh hồ sơ.')
    }
    let oldName: string | null
    try {
      oldName = await this.accounts.swapAvatarFileName(accountId, name)
    } catch (error) {
      // Đọc có khóa để chờ giao dịch trước kết thúc khi kết quả commit chưa rõ.
      try {
        if (!(await this.accounts.isAvatarReferenced(name))) await this.cleanup(name)
      } catch {
        this.logger.error(`Chưa xác định được tham chiếu của ảnh ${name}. Cần đối soát.`)
      }
      if (error instanceof NotFoundException) throw error
      throw new InternalServerErrorException('Không cập nhật được ảnh hồ sơ.')
    }
    if (oldName) await this.cleanup(oldName)
    return { hasAvatar: true }
  }

  async readForAccount(accountId: number) {
    let name = await this.accounts.findAvatarFileName(accountId)
    if (!name) throw new NotFoundException('Tài khoản chưa có ảnh.')
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const buffer = await this.storage.read(AVATAR_STORAGE, name)
        return new StreamableFile(buffer, { type: 'image/webp', length: buffer.length })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw new InternalServerErrorException('Không đọc được ảnh hồ sơ.')
        }
        const latest = await this.accounts.findAvatarFileName(accountId)
        if (!latest || latest === name) break
        name = latest
      }
    }
    throw new NotFoundException('Không tìm thấy ảnh.')
  }
}
