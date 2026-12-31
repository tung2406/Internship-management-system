import type { RoleName } from '../auth/auth-user'

export const MANAGED_ROLES = ['HR', 'MENTOR', 'THUC_TAP_SINH'] as const satisfies readonly Exclude<RoleName, 'QUAN_TRI'>[]
export type ManagedRole = (typeof MANAGED_ROLES)[number]
