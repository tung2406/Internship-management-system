import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

function tokenOptions(config: ConfigService, name: string, defaultSeconds: number) {
  const secret = config.get<string>(`${name}_SECRET`)?.trim()
  const expiresIn = Number(config.get<string>(`${name}_EXPIRES_IN`) || defaultSeconds)
  if (!secret || secret.length < 32) {
    throw new Error(`${name}_SECRET must contain at least 32 characters.`)
  }
  if (!Number.isSafeInteger(expiresIn) || expiresIn <= 0) {
    throw new Error(`${name}_EXPIRES_IN must be a positive number of seconds.`)
  }
  return { secret, expiresIn }
}

@Injectable()
export class JwtConfig {
  readonly access
  readonly refresh

  constructor(config: ConfigService) {
    this.access = tokenOptions(config, 'JWT_ACCESS', 3600)
    this.refresh = tokenOptions(config, 'JWT_REFRESH', 14 * 24 * 60 * 60)
    if (this.access.secret === this.refresh.secret) {
      throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.')
    }
  }
}
