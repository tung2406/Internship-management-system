import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, unlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'

// Mỗi feature định nghĩa nơi lưu và định dạng đầu ra, không nhận từ request.
export interface StorageTarget {
  readonly folder: string
  readonly extension: string
  readonly directoryEnv?: string
}

const STORED_NAME = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.([a-z0-9]+)$/i

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name)
  private readonly root: string

  constructor(private readonly config: ConfigService) {
    const root = config.get<string>('STORAGE_ROOT_DIR')
    this.root = root ? resolve(root) : resolve(__dirname, '../../../storage')
  }

  private directory({ folder, extension, directoryEnv }: StorageTarget) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(folder) || !/^[a-z0-9]+$/.test(extension)) {
      throw new Error('Invalid storage target')
    }
    const override = directoryEnv && this.config.get<string>(directoryEnv)
    return override ? resolve(override) : join(this.root, folder)
  }

  private path(target: StorageTarget, name: string) {
    const match = STORED_NAME.exec(name)
    if (!match || match[2].toLowerCase() !== target.extension) {
      throw new Error('Invalid stored file name')
    }
    return join(this.directory(target), name)
  }

  async write(target: StorageTarget, buffer: Buffer): Promise<string> {
    const directory = this.directory(target)
    await mkdir(directory, { recursive: true })
    const name = `${randomUUID()}.${target.extension}`
    const path = join(directory, name)
    // Chỉ dọn tệp khi chính lần ghi này đã tạo tệp thành công.
    const file = await open(path, 'wx', 0o600)
    try {
      try {
        await file.writeFile(buffer)
      } finally {
        await file.close()
      }
    } catch (error) {
      await unlink(path).catch(() => this.logger.warn(`Không thể dọn tệp ghi lỗi ${name}`))
      throw error
    }
    return name
  }

  read(target: StorageTarget, name: string) {
    return readFile(this.path(target, name))
  }

  async remove(target: StorageTarget, name: string) {
    try {
      await unlink(this.path(target, name))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }
}
