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
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { type EntityManager, IsNull, MoreThan, Not, Repository } from 'typeorm'
import { getMySqlErrorCode } from '../../database/mysql-error'
import { hashPassword, verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import { Account, AccountStatus } from '../accounts/entities/account.entity'
import { Role } from '../accounts/entities/role.entity'
import { MailService } from '../mail/mail.service'
import { type AuthSession, getActiveRole } from './auth-user'
import { ChangePasswordDto } from './dto/change-password.dto'
import { ForgotPasswordDto } from './dto/forgot-password.dto'
import { LoginDto, loginEmailKey } from './dto/login.dto'
import { ResendOtpDto, VerifyOtpDto } from './dto/otp.dto'
import { RegisterDto } from './dto/register.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { LoginSession } from './entities/login-session.entity'
import { Otp } from './entities/otp.entity'
import { PasswordReset } from './entities/password-reset.entity'
import { JwtConfig } from './jwt.config'
import { JwtStrategy } from './jwt.strategy'
import { OtpService } from './otp.service'

const RESET_MINUTES = 15
const REGISTRATION_CONFLICT = 'Email hoặc số căn cước đã được sử dụng.'
const INVALID_RESET = {
  statusCode: 400,
  code: 'RESET_TOKEN_INVALID',
  message: 'Quyền đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
}
const PASSWORD_UNCHANGED = {
  statusCode: 400,
  code: 'PASSWORD_UNCHANGED',
  message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
}
const BROWSER_SESSION_CHANGED = 'Phiên đăng nhập trên trình duyệt đã thay đổi. Vui lòng tải lại trang.'

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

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
    @InjectRepository(PasswordReset) private readonly resets: Repository<PasswordReset>,
    private readonly otp: OtpService,
    private readonly mail: MailService,
  ) {}

  async register(input: RegisterDto) {
    if (await this.accounts.findByEmail(input.email)) {
      throw new ConflictException('Email đã được sử dụng.')
    }
    if (await this.accounts.hasIdentityNumber(input.identityNumber)) {
      throw new ConflictException(REGISTRATION_CONFLICT)
    }

    await this.internRole()
    const { password, email, ...profile } = input
    return this.otp.issue({
      email, purpose: 'register',
      registration: { ...profile, passwordHash: await hashPassword(password) },
    })
  }

  private async internRole(manager?: EntityManager) {
    const role = await this.accounts.findRoleByName('THUC_TAP_SINH', manager?.getRepository(Role))
    if (!role) {
      throw new ServiceUnavailableException('Tạm thời chưa thể đăng ký tài khoản.')
    }
    return role
  }

  async forgotPassword({ email }: ForgotPasswordDto) {
    const account = await this.accounts.findForLogin(email)
    const active = account?.status === AccountStatus.Active &&
      loginEmailKey(account.email) === loginEmailKey(email)
    return this.otp.issue({
      purpose: 'forgot-password',
      email: active ? account.email : email,
      accountId: active ? account.id : null,
      passwordVersion: active ? hashToken(account.passwordHash) : null,
    })
  }

  resendOtp(input: ResendOtpDto) {
    return this.otp.issue(input)
  }

  async verifyOtp(input: VerifyOtpDto) {
    const result = await this.otp.verify(input, async (otp, manager) => {
      if (otp.purpose === 'register') return this.completeRegistration(otp, manager)

      if (!otp.accountId || !otp.passwordVersion) throw new UnauthorizedException()
      const account = await this.currentAccount(manager, otp.accountId, otp.email, otp.passwordVersion)
      if (otp.purpose === 'login') {
        if (getActiveRole(account) !== 'THUC_TAP_SINH') throw new UnauthorizedException()
        return this.createSession(manager, account, otp.rememberMe)
      }

      const token = randomBytes(32).toString('hex')
      const resets = manager.getRepository(PasswordReset)
      await resets.delete({ accountId: account.id, usedAt: IsNull() })
      const createdAt = new Date()
      await resets.insert({
        accountId: account.id,
        tokenHash: hashToken(token),
        createdAt,
        expiresAt: new Date(createdAt.getTime() + RESET_MINUTES * 60_000),
      })
      return { token, expiresIn: RESET_MINUTES * 60 }
    })
    // Return the conflict after committing consumption of the verified OTP.
    if (result === null) throw new ConflictException(REGISTRATION_CONFLICT)
    if ('fullName' in result) {
      this.mail.notify(result.email, 'register-success', result.fullName)
      return { message: 'Đăng ký thành công.' }
    }
    return result
  }

  private async completeRegistration(otp: Otp, manager: EntityManager) {
    const role = await this.internRole(manager)
    const profile = otp.registration
    if (!profile) throw new BadRequestException('Thiếu thông tin đăng ký.')
    try {
      await this.accounts.saveAccount(
        { ...profile, email: otp.email, roleId: role.id },
        manager.getRepository(Account),
      )
    } catch (error) {
      if (getMySqlErrorCode(error) === 'ER_DUP_ENTRY') {
        // Another account could have been created while the user entered the code.
        return null
      }
      throw error
    }
    return { email: otp.email, fullName: profile.fullName }
  }

  private async replacePassword(manager: EntityManager, account: Account, passwordHash: string) {
    // Lock OTP rows before the account, in the same order as verification.
    await manager.getRepository(Otp).delete({ accountId: account.id })
    // Only replace the exact password checked before entering the transaction.
    const changed = await manager.getRepository(Account).update(
      { id: account.id, status: AccountStatus.Active, passwordHash: account.passwordHash },
      { passwordHash },
    )
    return !!changed.affected
  }

  private async browserSession(token: string, accountId: number) {
    const payload = await this.strategy.verifyToken(token, 'refresh').catch(error => {
      if (error instanceof UnauthorizedException) throw new ConflictException(BROWSER_SESSION_CHANGED)
      throw error
    })
    if (Number(payload.sub) !== accountId) throw new ConflictException(BROWSER_SESSION_CHANGED)
    return payload
  }

  async changePassword(accountId: number, sessionId: string, input: ChangePasswordDto, cookie?: string) {
    const browser = cookie ? await this.browserSession(cookie, accountId) : undefined
    const account = await this.accounts.findForPasswordChange(accountId)
    if (!account) throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực.')
    if (!(await verifyPassword(input.currentPassword, account.passwordHash))) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'CURRENT_PASSWORD_INVALID',
        message: 'Mật khẩu hiện tại không chính xác.',
      })
    }
    if (input.newPassword === input.currentPassword) {
      throw new BadRequestException(PASSWORD_UNCHANGED)
    }

    const passwordHash = await hashPassword(input.newPassword)
    const refresh = await this.sessions.manager.transaction('READ COMMITTED', async manager => {
      if (!(await this.replacePassword(manager, account, passwordHash))) {
        throw new ConflictException('Mật khẩu đã thay đổi. Vui lòng thử lại.')
      }
      await manager.getRepository(PasswordReset).delete({ accountId, usedAt: IsNull() })

      // Logout or expiry during password verification must also cancel this change.
      const sessions = manager.getRepository(LoginSession)
      const current = await sessions.findOne({
        where: { id: sessionId, accountId },
        lock: { mode: 'pessimistic_write' },
      })
      if (!current || current.revokedAt || current.expiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực.')
      }

      // Another tab can replace the browser's shared cookie with a separate login.
      // Rebind it only if it still represents a live session of this account.
      if (browser && browser.sid !== sessionId) {
        const shared = await sessions.findOne({
          where: { id: browser.sid, accountId },
          lock: { mode: 'pessimistic_write' },
        })
        if (!shared || shared.revokedAt || shared.expiresAt.getTime() <= Date.now() ||
            shared.refreshTokenId !== browser.jti) {
          throw new ConflictException(BROWSER_SESSION_CHANGED)
        }
      }
      await sessions.update(
        { accountId, id: Not(sessionId), revokedAt: IsNull() },
        { revokedAt: new Date() },
      )
      if (!browser || browser.sid === sessionId) return

      const refreshTokenId = randomUUID()
      await sessions.update({ id: sessionId, accountId }, { refreshTokenId })
      return this.issueRefreshToken(
        String(accountId), sessionId, refreshTokenId, Math.floor(current.expiresAt.getTime() / 1000),
        browser.rememberMe ?? false,
      )
    })
    this.mail.notify(account.email, 'change-password-success', account.fullName)
    return { message: 'Đổi mật khẩu thành công.', refresh }
  }

  async resetPassword({ token, newPassword }: ResetPasswordDto) {
    const reset = await this.resets.findOne({
      where: { tokenHash: hashToken(token), usedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      select: {
        id: true,
        accountId: true,
        account: { id: true, email: true, fullName: true, passwordHash: true, status: true },
      },
      relations: { account: true },
    })
    if (reset?.account?.status !== AccountStatus.Active) throw new BadRequestException(INVALID_RESET)
    if (await verifyPassword(newPassword, reset.account.passwordHash)) {
      throw new BadRequestException(PASSWORD_UNCHANGED)
    }

    const passwordHash = await hashPassword(newPassword)
    await this.resets.manager.transaction('READ COMMITTED', async manager => {
      const { accountId } = reset
      if (!(await this.replacePassword(manager, reset.account, passwordHash))) {
        throw new BadRequestException(INVALID_RESET)
      }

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
    this.mail.notify(reset.account.email, 'reset-success', reset.account.fullName)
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

    const passwordVersion = hashToken(passwordHash)
    if (getActiveRole(account) === 'THUC_TAP_SINH') {
      return this.otp.issue({
        purpose: 'login', email: account.email, accountId: account.id, passwordVersion, rememberMe,
      }, async manager => {
        const current = await this.currentAccount(manager, account.id, account.email, passwordVersion)
        if (getActiveRole(current) !== 'THUC_TAP_SINH') throw new UnauthorizedException()
      })
    }

    return this.sessions.manager.transaction(async manager => {
      const current = await this.currentAccount(manager, account.id, account.email, passwordVersion)
      // A role change during bcrypt must not bypass mandatory OTP.
      if (getActiveRole(current) === 'THUC_TAP_SINH') throw new UnauthorizedException()
      return this.createSession(manager, current, rememberMe)
    })
  }

  private async currentAccount(manager: EntityManager, id: number, email: string, version: string) {
    const account = await manager.getRepository(Account).findOne({
      where: { id },
      select: { id: true, email: true, passwordHash: true, status: true, role: { name: true } },
      relations: { role: true },
      lock: { mode: 'pessimistic_write' },
    })
    if (account?.status !== AccountStatus.Active || account.email !== email ||
        hashToken(account.passwordHash) !== version) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.')
    }
    return account
  }

  private async createSession(manager: EntityManager, account: Account, rememberMe = false) {
    const sid = randomUUID()
    const refreshTokenId = randomUUID()
    const refreshExp = Math.floor(Date.now() / 1000) + this.config.refresh.expiresIn
    const result = await this.issueTokens(account, sid, refreshTokenId, refreshExp, rememberMe)
    await manager.getRepository(LoginSession).insert({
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
    return {
      accessToken,
      user: { accountNo, email: account.email, role, exp },
      ...await this.issueRefreshToken(accountNo, sid, refreshTokenId, refreshExp, rememberMe),
    }
  }

  private async issueRefreshToken(
    accountNo: string, sid: string, refreshTokenId: string, refreshExp: number, rememberMe: boolean,
  ) {
    const refreshToken = await this.jwt.signAsync(
      { sub: accountNo, sid, type: 'refresh', jti: refreshTokenId, exp: refreshExp, rememberMe },
      { secret: this.config.refresh.secret },
    )
    return { refreshToken, refreshExp, rememberMe }
  }
}
