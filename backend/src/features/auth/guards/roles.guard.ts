import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { AuthRequest, RoleName } from '../auth-user'
import { ROLES_KEY } from '../decorators/roles.decorator'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const { user } = context.switchToHttp().getRequest<AuthRequest>()
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập.')

    const roles = this.reflector.getAllAndOverride<RoleName[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (roles && !roles.some(role => user.role.includes(role))) {
      throw new ForbiddenException('Bạn không có quyền truy cập chức năng này.')
    }
    return true
  }
}
