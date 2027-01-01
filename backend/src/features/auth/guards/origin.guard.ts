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

// Password changes can also be requested by clients using only a Bearer token.
@Injectable()
export class CookieOriginGuard extends OriginGuard {
  override canActivate(context: ExecutionContext) {
    const { cookie } = context.switchToHttp().getRequest<AuthRequest>().headers
    return !cookie || super.canActivate(context)
  }
}
