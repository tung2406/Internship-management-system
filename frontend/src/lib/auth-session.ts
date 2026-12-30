import { z } from 'zod'

const sessionClaims = z.object({
  sub: z.string().min(1),
  role: z.array(z.string()),
  exp: z.number().int(),
})

// The login token contains the account ID and roles, but not the email.
// These claims restore the UI only. API authorization belongs to the server.
export function readSessionUser(token: string) {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some(part => !part)) return null

  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const { sub, role, exp } = sessionClaims.parse(JSON.parse(atob(payload)))
    if (exp <= Date.now() / 1000) return null
    return { accountNo: sub, role, exp }
  } catch {
    return null
  }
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
