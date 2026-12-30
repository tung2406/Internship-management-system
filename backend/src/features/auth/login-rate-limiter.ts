import { Injectable } from '@nestjs/common'
import { loginEmailKey } from './dto/login.dto'

const WINDOW_MS = 60_000
const MAX_KEYS = 10_000
const IP_LIMIT = 30
const EMAIL_LIMIT = 5

class AttemptCounter {
  private readonly windows = new Map<string, { count: number; expiresAt: number }>()

  constructor(private readonly limit: number) {}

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
    this.windows.set(key, { count: 1, expiresAt: now + WINDOW_MS })
    return 0
  }

  reset(key: string) {
    this.windows.delete(key)
  }
}

@Injectable()
export class LoginRateLimiter {
  private readonly byIp = new AttemptCounter(IP_LIMIT)
  private readonly byEmail = new AttemptCounter(EMAIL_LIMIT)

  consume(ip: string, email: string): number {
    // Count before the first await so simultaneous requests share the same limits.
    const now = Date.now()
    return this.byIp.consume(ip, now) || this.byEmail.consume(loginEmailKey(email), now)
  }

  resetEmail(email: string) {
    this.byEmail.reset(loginEmailKey(email))
  }
}
