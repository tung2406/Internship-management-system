import {
  BadRequestException,
  ConflictException,
  GoneException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { InjectRepository } from '@nestjs/typeorm'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { IsNull, MoreThan, QueryFailedError, Repository } from 'typeorm'
import { hashPassword, verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import { Account, AccountStatus } from '../accounts/entities/account.entity'
import { type AuthSession, getActiveRole } from './auth-user'
import { ForgotPasswordDto } from './dto/forgot-password.dto'
import { LoginDto, loginEmailKey } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { LoginSession } from './entities/login-session.entity'
import { PasswordReset } from './entities/password-reset.entity'
import { JwtConfig } from './jwt.config'
import { JwtStrategy } from './jwt.strategy'
import { PasswordResetMailer } from './password-reset-mailer'

const RESET_MINUTES = 15
const INVALID_RESET = 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.'

function hashResetToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)
  // Run bcrypt for unknown emails too, using a hash generated once per service.
  private readonly dummyHash = hashPassword('')

  constructor(
    private readonly accounts: AccountsService,
    private readonly jwt: JwtService,
    private readonly config: JwtConfig,
    private readonly strategy: JwtStrategy,
    @InjectRepository(LoginSession) private readonly sessions: Repository<LoginSession>,
    @InjectRepository(PasswordReset) private readonly resets: Repository<PasswordReset>,
    private readonly mailer: PasswordResetMailer,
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

  forgotPassword({ email }: ForgotPasswordDto) {
    this.mailer.ensureConfigured()
    // Do not let account lookup or SMTP latency reveal whether the email is registered.
    void this.sendResetLink(email).catch(() => {
      this.logger.error('Không thể tạo hoặc gửi liên kết đặt lại mật khẩu.')
    })
    return { message: 'Nếu email đã được đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu.' }
  }

  private async sendResetLink(email: string) {
    const token = randomBytes(32).toString('hex')
    const tokenHash = hashResetToken(token)
    // Avoid MySQL gap locks when different accounts replace links at the same time.
    // The account row lock still serializes requests for the same address.
    const recipient = await this.resets.manager.transaction('READ COMMITTED', async manager => {
      const account = await manager.getRepository(Account).findOne({
        where: { email, status: AccountStatus.Active },
        select: { id: true, email: true },
        lock: { mode: 'pessimistic_write' },
      })
      if (!account || loginEmailKey(account.email) !== loginEmailKey(email)) return

      const resets = manager.getRepository(PasswordReset)
      await resets.delete({ accountId: account.id, usedAt: IsNull() })
      const createdAt = new Date()
      await resets.insert({
        accountId: account.id,
        tokenHash,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + RESET_MINUTES * 60_000),
      })
      return account.email
    })
    if (!recipient) return

    try {
      await this.mailer.send(recipient, token, RESET_MINUTES)
    } catch (error) {
      await this.resets.delete({ tokenHash, usedAt: IsNull() })
      throw error
    }
  }

  async resetPassword({ token, newPassword }: ResetPasswordDto) {
    const reset = await this.resets.findOne({
      where: { tokenHash: hashResetToken(token), usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      select: { id: true, accountId: true, account: { id: true, passwordHash: true, status: true } },
      relations: { account: true },
    })
    if (reset?.account?.status !== AccountStatus.Active) throw new BadRequestException(INVALID_RESET)
    if (await verifyPassword(newPassword, reset.account.passwordHash)) {
      throw new BadRequestException('Mật khẩu mới phải khác mật khẩu hiện tại.')
    }

    const passwordHash = await hashPassword(newPassword)
    await this.resets.manager.transaction(async manager => {
      const { accountId } = reset
      const changed = await manager.getRepository(Account).update(
        { id: accountId, status: AccountStatus.Active, passwordHash: reset.account.passwordHash },
        { passwordHash },
      )
      if (!changed.affected) throw new BadRequestException(INVALID_RESET)

      // Recheck after bcrypt and any lock wait. A failed claim rolls back the password change.
      const now = new Date()
      const used = await manager.getRepository(PasswordReset).update(
        { id: reset.id, usedAt: IsNull(), expiresAt: MoreThan(now) },
        { usedAt: now },
      )
      if (!used.affected) throw new BadRequestException(INVALID_RESET)
      await manager.getRepository(LoginSession).update(
        { accountId, revokedAt: IsNull() },
        { revokedAt: now },
      )
    })
    return { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' }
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
    await this.sessions.manager.transaction(async manager => {
      // A password reset may have finished while login was verifying the old password.
      const current = await manager.getRepository(Account).findOne({
        where: { id: account.id },
        select: { id: true, passwordHash: true },
        lock: { mode: 'pessimistic_read' },
      })
      if (current?.passwordHash !== passwordHash) {
        throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.')
      }
      await manager.getRepository(LoginSession).insert({
        id: sid,
        accountId: account.id,
        refreshTokenId,
        expiresAt: new Date(refreshExp * 1000),
      })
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
