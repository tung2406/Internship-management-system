import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import type { AuthRequest } from '../auth-user'
import { JwtStrategy } from '../jwt.strategy'

export function readBearerToken(authorization?: string) {
  const token = /^Bearer +(\S+)$/i.exec(authorization ?? '')?.[1]
  if (!token) {
    throw new UnauthorizedException('Vui lòng gửi Access Token theo dạng Bearer.')
  }
  return token
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly strategy: JwtStrategy) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>()
    const token = readBearerToken(request.headers.authorization)
    const { sessionId, ...user } = await this.strategy.validate(token)
    request.user = user
    request.sessionId = sessionId
    return true
  }
}
