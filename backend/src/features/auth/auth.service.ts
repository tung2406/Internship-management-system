import {
  BadRequestException,
  ConflictException,
  GoneException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { InjectRepository } from '@nestjs/typeorm'
import { randomUUID } from 'node:crypto'
import { IsNull, QueryFailedError, Repository } from 'typeorm'
import { hashPassword, verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import type { Account } from '../accounts/entities/account.entity'
import { type AuthSession, getActiveRole } from './auth-user'
import { LoginDto, loginEmailKey } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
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

  async register(input: RegisterDto) {
    if (input.dateOfBirth && new Date(`${input.dateOfBirth}T00:00:00`) > new Date()) {
      throw new BadRequestException('Ngày sinh không được sau hôm nay.')
    }
    if (await this.accounts.findByEmail(input.email)) {
      throw new ConflictException('Email đã được sử dụng.')
    }

    const role = await this.accounts.findRoleByName('THUC_TAP_SINH')
    if (!role) {
      throw new ServiceUnavailableException('Tạm thời chưa thể đăng ký tài khoản.')
    }

    try {
      await this.accounts.create({ ...input, roleId: role.id })
    } catch (error) {
      // Unique indexes also handle concurrent registrations with the same email.
      if (error instanceof QueryFailedError && error.driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Email hoặc số căn cước đã được sử dụng.')
      }
      throw error
    }
    return { message: 'Đăng ký thành công.' }
  }

  async login({ email, password, rememberMe }: LoginDto) {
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
    const refreshTokenId = randomUUID()
    const refreshExp = Math.floor(Date.now() / 1000) + this.config.refresh.expiresIn
    const result = await this.issueTokens(account, sid, refreshTokenId, refreshExp, rememberMe)
    await this.sessions.insert({
      id: sid,
      accountId: account.id,
      refreshTokenId,
      expiresAt: new Date(refreshExp * 1000),
    })
    return result
  }

  async refreshToken(token: string) {
    const payload = await this.strategy.verifyToken(token, 'refresh')
    const result = await this.sessions.manager.transaction(async manager => {
      const sessions = manager.getRepository(LoginSession)
      const account = await this.strategy.getSessionAccount(payload, sessions)
      const active = { id: payload.sid, accountId: account.id, revokedAt: IsNull() }
      const refreshTokenId = randomUUID()
      // Only one request can replace the current jti, even with concurrent refreshes.
      const { affected } = await sessions.update(
        { ...active, refreshTokenId: payload.jti },
        { refreshTokenId },
      )
      if (!affected) {
        const revoked = await sessions.update(active, { revokedAt: new Date() })
        if (!revoked.affected) {
          throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực.')
        }
        return null
      }
      if (payload.exp * 1000 <= Date.now()) {
        throw new UnauthorizedException('Refresh Token đã hết hạn.')
      }
      return this.issueTokens(account, payload.sid, refreshTokenId, payload.exp, payload.rememberMe)
    })

    // Throw after commit so the revocation survives the failed refresh.
    if (!result) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        code: 'REFRESH_TOKEN_REUSED',
        message: 'Refresh Token đã được sử dụng. Vui lòng đăng nhập lại.',
      })
    }
    return result
  }

  async logout(token: string, type: 'access' | 'refresh', cookieToken?: string) {
    let session
    try {
      session = await this.strategy.verifyToken(token, type)
    } catch (error) {
      // Only a signed, expired access token can fall back to its own refresh cookie.
      if (!(error instanceof GoneException)) throw error
      if (!cookieToken) throw new UnauthorizedException('Thiếu Refresh Token.')
      session = await this.strategy.verifyToken(cookieToken, 'refresh')
      const expired = this.jwt.decode(token)
      if (session.sid !== expired.sid || session.sub !== expired.sub) {
        throw new UnauthorizedException('Phiên đăng nhập đã thay đổi.')
      }
    }
    await this.sessions.update(
      { id: session.sid, accountId: Number(session.sub), revokedAt: IsNull() },
      { revokedAt: new Date() },
    )
    return !!cookieToken && this.jwt.decode(cookieToken)?.sid === session.sid
  }

  private async issueTokens(
    account: Account,
    sid: string,
    refreshTokenId: string,
    refreshExp: number,
    rememberMe = false,
  ): Promise<AuthSession> {
    const accountNo = String(account.id)
    const role = [getActiveRole(account)]
    const accessToken = await this.jwt.signAsync(
      { sub: accountNo, role, sid, type: 'access', jti: randomUUID() },
      this.config.access,
    )
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken)
    const refreshToken = await this.jwt.signAsync(
      { sub: accountNo, sid, type: 'refresh', jti: refreshTokenId, exp: refreshExp, rememberMe },
      { secret: this.config.refresh.secret },
    )
    return {
      accessToken,
      user: { accountNo, email: account.email, role, exp },
      refreshToken,
      refreshExp,
      rememberMe,
    }
  }
}
