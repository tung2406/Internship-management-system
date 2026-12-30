import { GoneException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { InjectRepository } from '@nestjs/typeorm'
import { randomUUID } from 'node:crypto'
import { IsNull, Repository } from 'typeorm'
import { hashPassword, verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import type { Account } from '../accounts/entities/account.entity'
import { getActiveRole } from './auth-user'
import { LoginDto, loginEmailKey } from './dto/login.dto'
import { LoginSession } from './entities/login-session.entity'
import { JwtConfig } from './jwt.config'
import { JwtStrategy } from './jwt.strategy'

@Injectable()
export class AuthService {
  // Run bcrypt for unknown emails too, using a hash generated once per service.
  private readonly dummyHash = hashPassword('')

  constructor(
    private readonly accounts: AccountsService,
    private readonly jwt: JwtService,
    private readonly config: JwtConfig,
    private readonly strategy: JwtStrategy,
    @InjectRepository(LoginSession) private readonly sessions: Repository<LoginSession>,
  ) {}

  async login({ email, password }: LoginDto) {
    const candidate = await this.accounts.findForLogin(email)
    // MySQL can match different accents. Require the same email key as the limiter.
    const account =
      candidate && loginEmailKey(candidate.email) === loginEmailKey(email) ? candidate : null
    const passwordHash = account?.passwordHash ?? (await this.dummyHash)
    const matches = await verifyPassword(password, passwordHash)
    if (!account || !matches) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.')
    }

    const sid = randomUUID()
    const result = await this.issueAccessToken(account, sid)
    const refreshToken = await this.jwt.signAsync(
      { sub: String(account.id), sid, type: 'refresh' },
      this.config.refresh,
    )
    const { exp } = this.jwt.decode<{ exp: number }>(refreshToken)
    await this.sessions.insert({
      id: sid,
      accountId: account.id,
      expiresAt: new Date(exp * 1000),
    })
    return { ...result, refreshToken }
  }

  async refreshToken(token: string) {
    const payload = await this.strategy.verifyToken(token, 'refresh')
    const account = await this.strategy.getSessionAccount(payload)
    return this.issueAccessToken(account, payload.sid)
  }

  async logout(token: string, type: 'access' | 'refresh', cookieToken?: string) {
    let session
    try {
      session = await this.strategy.verifyToken(token, type)
    } catch (error) {
      // Only a signed, expired access token can fall back to its own refresh cookie.
      if (!(error instanceof GoneException) || !cookieToken) throw error
      session = await this.strategy.verifyToken(cookieToken, 'refresh')
      const expired = this.jwt.decode(token)
      if (session.sid !== expired.sid || session.sub !== expired.sub) throw error
    }
    await this.sessions.update(
      { id: session.sid, accountId: Number(session.sub), revokedAt: IsNull() },
      { revokedAt: new Date() },
    )
    return !!cookieToken && this.jwt.decode(cookieToken)?.sid === session.sid
  }

  private async issueAccessToken(account: Account, sid: string) {
    const accountNo = String(account.id)
    const role = [getActiveRole(account)]
    const accessToken = await this.jwt.signAsync(
      { sub: accountNo, role, sid, type: 'access', jti: randomUUID() },
      this.config.access,
    )
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken)
    return {
      accessToken,
      user: { accountNo, email: account.email, role, exp },
    }
  }
}
