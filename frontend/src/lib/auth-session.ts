import { z } from 'zod'

const sessionClaims = z.object({
  sub: z.string().min(1),
  sid: z.string().optional(),
  role: z.array(z.string()),
  exp: z.number().int(),
})

// The login token contains the account ID and roles, but not the email.
// These claims restore the UI only. API authorization belongs to the server.
function readClaims(token: string) {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some(part => !part)) return null

  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    return sessionClaims.parse(JSON.parse(atob(payload)))
  } catch {
    return null
  }
}

export function readSessionUser(token: string) {
  const claims = readClaims(token)
  if (!claims || claims.exp <= Date.now() / 1000) return null
  return { accountNo: claims.sub, role: claims.role, exp: claims.exp }
}

export function readSessionId(token: string) {
  return readClaims(token)?.sid ?? ''
}

export function sameSession(first: string, second: string) {
  const sid = readSessionId(first)
  return !!sid && sid === readSessionId(second)
}

export type DashboardRole = 'intern' | 'mentor' | 'hr' | 'admin'

export function getDashboardRole(roles?: string[]): DashboardRole | null {
  // Each account has one role. Never guess a role for an unknown account.
  if (roles?.length !== 1) return null
  switch (roles[0]) {
    case 'THUC_TAP_SINH':
      return 'intern'
    case 'MENTOR':
      return 'mentor'
    case 'HR':
      return 'hr'
    case 'QUAN_TRI':
      return 'admin'
    default:
      return null
  }
}
