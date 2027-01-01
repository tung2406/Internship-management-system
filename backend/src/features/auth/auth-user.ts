import { ForbiddenException } from '@nestjs/common'
import type { IncomingMessage } from 'node:http'
import { Account, AccountStatus } from '../accounts/entities/account.entity'

const ROLE_NAMES = ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH'] as const
export type RoleName = (typeof ROLE_NAMES)[number]

export interface AuthUser {
  accountNo: string
  email: string
  role: RoleName[]
  exp: number
}

export interface AuthSession {
  accessToken: string
  user: AuthUser
  refreshToken: string
  refreshExp: number
  rememberMe: boolean
}

export interface AuthRequest extends IncomingMessage {
  user?: AuthUser
  sessionId?: string
}

export function getActiveRole(account: Account) {
  if (account.status !== AccountStatus.Active) {
    throw new ForbiddenException('Tài khoản đã bị khóa.')
  }

  const name = account.role?.name?.trim()
  const role = ROLE_NAMES.find(value => value === name)
  if (!role) {
    throw new ForbiddenException('Tài khoản chưa được cấp vai trò hợp lệ.')
  }
  return role
}
