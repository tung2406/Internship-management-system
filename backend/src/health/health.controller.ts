import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'
import { DatabaseService } from '../database/database.service'

@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  check() {
    return { status: 'ok' }
  }

  @Get('db')
  async checkDatabase() {
    try {
      await this.database.checkConnection()
    } catch {
      throw new ServiceUnavailableException('MySQL is unavailable')
    }

    return { status: 'ok' }
  }
}
