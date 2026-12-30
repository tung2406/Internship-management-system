import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { AuthRequest } from '../auth-user'

export function getFrontendOrigins(config: ConfigService) {
  const origin = config.get<string>('FRONTEND_ORIGIN')?.trim()
  return origin ? [origin] : ['http://localhost:5173', 'http://127.0.0.1:5173']
}

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const { origin } = context.switchToHttp().getRequest<AuthRequest>().headers
    if (!origin || origin === 'null' || !getFrontendOrigins(this.config).includes(origin)) {
      throw new ForbiddenException('Origin không hợp lệ.')
    }
    return true
  }
}
