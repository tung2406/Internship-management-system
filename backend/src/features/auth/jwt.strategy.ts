import { GoneException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService, TokenExpiredError } from '@nestjs/jwt'
import { InjectRepository } from '@nestjs/typeorm'
import { isUUID } from 'class-validator'
import { Repository } from 'typeorm'
import { AccountsService } from '../accounts/accounts.service'
import { AuthUser, getActiveRole } from './auth-user'
import { LoginSession } from './entities/login-session.entity'
import { JwtConfig } from './jwt.config'

type TokenType = 'access' | 'refresh'

interface TokenPayload {
  type: TokenType
  sub: string
  sid: string
  jti: string
  rememberMe?: boolean
  exp: number
}

function isValidPayload(payload: TokenPayload | null, type: TokenType) {
  return (
    payload?.type === type &&
    typeof payload.sub === 'string' &&
    /^[1-9]\d{0,9}$/.test(payload.sub) &&
    Number(payload.sub) <= 2147483647 &&
    isUUID(payload.sid, '4') &&
    (type !== 'refresh' || isUUID(payload.jti, '4')) &&
    Number.isSafeInteger(payload.exp)
  )
}

@Injectable()
export class JwtStrategy {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: JwtConfig,
    private readonly accounts: AccountsService,
    @InjectRepository(LoginSession) private readonly sessions: Repository<LoginSession>,
  ) {}

  async verifyToken(token: string, type: TokenType) {
    let payload: TokenPayload
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(token, {
        secret: this.config[type].secret,
        algorithms: ['HS256'],
      })
    } catch (error) {
      // Only a signed, expired access token should trigger a refresh on the client.
      if (
        type === 'access' &&
        error instanceof TokenExpiredError &&
        isValidPayload(this.jwt.decode(token), type)
      ) {
        throw new GoneException({
          statusCode: HttpStatus.GONE,
          code: 'ACCESS_TOKEN_EXPIRED',
          message: 'Access Token đã hết hạn.',
        })
      }
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn.')
    }
    if (!isValidPayload(payload, type)) {
      throw new UnauthorizedException('Token không hợp lệ.')
    }
    return payload
  }

  async getSessionAccount(payload: TokenPayload, sessions = this.sessions) {
    const session = await this.accounts.findSessionWithAccount(
      Number(payload.sub),
      payload.sid,
      sessions,
    )
    if (!session?.account || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực.')
    }

    return session.account
  }

  async validate(token: string): Promise<AuthUser & { sessionId: string }> {
    const payload = await this.verifyToken(token, 'access')
    const account = await this.getSessionAccount(payload)
    return {
      sessionId: payload.sid,
      accountNo: String(account.id),
      email: account.email,
      role: [getActiveRole(account)],
      exp: payload.exp,
    }
  }
}
