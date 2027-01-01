import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common'
import type { AuthRequest } from '../auth-user'

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { user } = context.switchToHttp().getRequest<AuthRequest>()
  if (!user) throw new UnauthorizedException('Vui lòng đăng nhập.')
  return user
})

export const CurrentSessionId = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { sessionId } = context.switchToHttp().getRequest<AuthRequest>()
  if (!sessionId) throw new UnauthorizedException('Vui lòng đăng nhập.')
  return sessionId
})
