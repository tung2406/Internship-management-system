import { SetMetadata } from '@nestjs/common'
import type { RoleName } from '../auth-user'

export const ROLES_KEY = 'roles'
export const Roles = (...roles: RoleName[]) => SetMetadata(ROLES_KEY, roles)
