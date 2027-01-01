import { Injectable } from '@nestjs/common'
import { loginEmailKey } from './dto/login.dto'

const WINDOW_MS = 60_000
const MAX_KEYS = 10_000
const IP_LIMIT = 30
const EMAIL_LIMIT = 5
const RECOVERY_EMAIL_LIMIT = 3
const RECOVERY_WINDOW_MS = 15 * 60_000

class AttemptCounter {
  private readonly windows = new Map<string, { count: number; expiresAt: number }>()

  constructor(
    private readonly limit: number,
    private readonly windowMs = WINDOW_MS,
  ) {}

  consume(key: string, now: number): number {
    const current = this.windows.get(key)
    if (current && current.expiresAt > now) {
      if (current.count >= this.limit) {
        return Math.ceil((current.expiresAt - now) / 1000)
      }
      current.count++
      return 0
    }

    // Fixed windows expire in insertion order. Bound memory even for distinct emails.
    for (const [oldestKey, window] of this.windows) {
      if (window.expiresAt > now && this.windows.size < MAX_KEYS) break
      this.windows.delete(oldestKey)
    }
    this.windows.set(key, { count: 1, expiresAt: now + this.windowMs })
    return 0
  }

  reset(key: string) {
    this.windows.delete(key)
  }
}

class CredentialRateLimiter {
  private readonly byIp = new AttemptCounter(IP_LIMIT)
  protected readonly byEmail = new AttemptCounter(EMAIL_LIMIT)

  consume(ip: string, email: string): number {
    // Count before the first await so simultaneous requests share the same limits.
    const now = Date.now()
    return this.byIp.consume(ip, now) || this.byEmail.consume(loginEmailKey(email), now)
  }
}

// Give each operation its own attempt budget.
@Injectable()
export class RegistrationRateLimiter extends CredentialRateLimiter {}

@Injectable()
export class PasswordChangeRateLimiter extends CredentialRateLimiter {}

@Injectable()
export class OtpRateLimiter {
  private readonly byIp = new AttemptCounter(IP_LIMIT)

  consume(ip: string) {
    return this.byIp.consume(ip, Date.now())
  }
}

@Injectable()
export class LoginRateLimiter extends CredentialRateLimiter {
  resetEmail(email: string) {
    this.byEmail.reset(loginEmailKey(email))
  }
}

@Injectable()
export class PasswordRecoveryRateLimiter {
  private readonly byIp = new AttemptCounter(IP_LIMIT)
  private readonly byEmail = new AttemptCounter(RECOVERY_EMAIL_LIMIT, RECOVERY_WINDOW_MS)
  private readonly resetByIp = new AttemptCounter(IP_LIMIT)

  consume(ip: string, email?: string): number {
    const now = Date.now()
    if (!email) return this.resetByIp.consume(ip, now)
    return this.byIp.consume(ip, now) || this.byEmail.consume(loginEmailKey(email), now)
  }
}
