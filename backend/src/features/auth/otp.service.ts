import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { type EntityManager, LessThanOrEqual, Repository } from 'typeorm'
import { getMySqlErrorCode } from '../../database/mysql-error'
import { MailService } from '../mail/mail.service'
import { loginEmailKey } from './dto/login.dto'
import type { ResendOtpDto, VerifyOtpDto } from './dto/otp.dto'
import { Otp } from './entities/otp.entity'

const OTP_MINUTES = 5
const MAX_ATTEMPTS = 5
const MAX_RESENDS = 3
const COOLDOWN_SECONDS = 60

type NewOtp =
  | { purpose: 'register'; email: string; registration: NonNullable<Otp['registration']> }
  | { purpose: 'login'; email: string; accountId: number; passwordVersion: string; rememberMe?: boolean }
  | { purpose: 'forgot-password'; email: string; accountId: number | null; passwordVersion: string | null }

function invalidOtp() {
  return new BadRequestException({
    statusCode: 400, code: 'OTP_INVALID', message: 'Mã OTP không đúng hoặc đã hết hạn.',
  })
}

function limited(code: string, message: string, retryAfter?: number) {
  return new HttpException({ statusCode: 429, code, message, retryAfter }, 429)
}

function remainingCooldown(sentAt: Date) {
  return Math.max(0, COOLDOWN_SECONDS - Math.floor((Date.now() - sentAt.getTime()) / 1000))
}

function checkAttempts(attempts: number) {
  if (attempts >= MAX_ATTEMPTS) {
    throw limited('OTP_ATTEMPTS_EXCEEDED', 'Bạn đã nhập sai quá nhiều lần. Vui lòng bắt đầu lại.')
  }
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name)

  constructor(
    @InjectRepository(Otp) private readonly otps: Repository<Otp>,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  private digest(otp: Otp, code: string) {
    const secret = this.config.get<string>('OTP_SECRET')?.trim()
    const shared = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'MAILERSEND_API_KEY']
      .some(key => secret === this.config.get<string>(key)?.trim())
    if (!secret || secret.length < 32 || shared) {
      throw new ServiceUnavailableException({
        statusCode: 503, code: 'OTP_UNAVAILABLE', message: 'Tạm thời chưa thể xác thực OTP.',
      })
    }
    const { requestId, emailKey, purpose, accountId, resends } = otp
    return createHmac('sha256', secret)
      .update(JSON.stringify([requestId, emailKey, purpose, accountId, resends, code]))
      .digest('hex')
  }

  private checkCooldown(sentAt: Date) {
    const seconds = remainingCooldown(sentAt)
    if (seconds > 0) {
      throw limited('OTP_COOLDOWN', `Vui lòng chờ ${seconds} giây trước khi gửi lại mã.`, seconds)
    }
  }

  private async lockRequest(manager: EntityManager, input: ResendOtpDto) {
    const otp = await manager.getRepository(Otp).findOne({
      where: { requestId: input.requestId, emailKey: loginEmailKey(input.email), purpose: input.purpose },
      lock: { mode: 'pessimistic_write' },
    })
    if (!otp || otp.expiresAt.getTime() <= Date.now()) throw invalidOtp()
    checkAttempts(otp.attempts)
    return otp
  }

  private async startRequest(
    manager: EntityManager,
    input: NewOtp,
    validate?: (manager: EntityManager) => Promise<void>,
  ) {
    const repository = manager.getRepository(Otp)
    const emailKey = loginEmailKey(input.email)
    const current = await repository.findOne({
      where: { emailKey, purpose: input.purpose },
      lock: { mode: 'pessimistic_write' },
    })
    // Lock OTP before account, just like verification and password changes.
    await validate?.(manager)
    if (current) {
      // A code for a previous password must not delay a fresh, verified login.
      if (input.purpose !== 'login' || current.passwordVersion === input.passwordVersion) {
        this.checkCooldown(current.sentAt)
      }
      await repository.delete({ requestId: current.requestId })
    }
    return repository.create({
      accountId: null, registration: null, passwordVersion: null,
      ...input, emailKey, requestId: randomUUID(), attempts: 0, resends: 0,
    })
  }

  async issue(input: NewOtp | ResendOtpDto, validate?: (manager: EntityManager) => Promise<void>) {
    this.mail.ensureConfigured()
    // Purge expired challenges, including unfinished registration data.
    await this.otps.delete({ expiresAt: LessThanOrEqual(new Date(Date.now())) })
    const { otp, code } = await this.otps.manager.transaction('READ COMMITTED', async manager => {
      const repository = manager.getRepository(Otp)
      const resend = 'requestId' in input
      const otp = resend
        ? await this.lockRequest(manager, input)
        : await this.startRequest(manager, input, validate)
      if (resend) {
        if (otp.resends >= MAX_RESENDS) {
          throw limited('OTP_RESEND_LIMIT', 'Đã hết lượt gửi lại mã. Vui lòng bắt đầu lại.')
        }
        this.checkCooldown(otp.sentAt)
      }

      let code: string
      do {
        code = String(randomInt(1_000_000)).padStart(6, '0')
      } while (otp.codeHash && this.digest(otp, code) === otp.codeHash)
      if (resend) otp.resends++
      otp.sentAt = new Date(Date.now())
      otp.expiresAt = new Date(otp.sentAt.getTime() + OTP_MINUTES * 60_000)
      otp.codeHash = this.digest(otp, code)
      try {
        if (resend) await repository.save(otp)
        else await repository.insert(otp)
      } catch (error) {
        // Two simultaneous first requests can both observe an empty slot.
        if (getMySqlErrorCode(error) === 'ER_DUP_ENTRY') {
          throw limited('OTP_COOLDOWN', 'Vui lòng chờ trước khi gửi lại mã.', COOLDOWN_SECONDS)
        }
        throw error
      }
      return { otp, code }
    })

    const recovery = otp.purpose === 'forgot-password'
    if (recovery) {
      // The same challenge, response and limits apply even to unknown or locked emails.
      if (otp.accountId) {
        void this.deliver(otp, code).catch(() => {
          this.logger.error('Không thể gửi mã khôi phục mật khẩu.')
        })
      }
    } else {
      await this.deliver(otp, code)
    }
    return {
      otpRequired: true,
      purpose: otp.purpose,
      requestId: otp.requestId,
      expiresIn: OTP_MINUTES * 60,
      resendAfter: COOLDOWN_SECONDS,
      message: recovery
        ? 'Nếu email đã được đăng ký, bạn sẽ nhận được mã OTP.'
        : 'Mã OTP đã được gửi đến email của bạn.',
    }
  }

  private async deliver(otp: Otp, code: string) {
    try {
      await this.mail.send(otp.email, otp.purpose, { code, minutes: OTP_MINUTES })
    } catch (error) {
      // A delayed failure must never invalidate a newer code.
      await this.otps.update({ requestId: otp.requestId, resends: otp.resends }, { codeHash: null })
      const retryAfter = remainingCooldown(otp.sentAt)
      if (error instanceof ServiceUnavailableException && retryAfter > 0) {
        throw new ServiceUnavailableException({
          statusCode: 503,
          code: 'MAIL_UNAVAILABLE',
          message: `Không thể gửi email. Vui lòng thử lại sau ${retryAfter} giây.`,
          retryAfter,
        })
      }
      throw error
    }
  }

  async verify<T>(input: VerifyOtpDto, complete: (otp: Otp, manager: EntityManager) => Promise<T>) {
    const result = await this.otps.manager.transaction('READ COMMITTED', async manager => {
      const otp = await this.lockRequest(manager, input)
      const repository = manager.getRepository(Otp)
      const digest = this.digest(otp, input.code)
      const matches = otp.codeHash && timingSafeEqual(Buffer.from(digest), Buffer.from(otp.codeHash))
      if (!matches || (otp.purpose !== 'register' && !otp.accountId)) {
        await repository.update({ requestId: otp.requestId }, { attempts: otp.attempts + 1 })
        return { failed: true as const, attempts: otp.attempts + 1 }
      }
      // Consumption and the account/session/reset write commit together.
      await repository.delete({ requestId: otp.requestId })
      return { failed: false as const, value: await complete(otp, manager) }
    })
    // Throw after commit so an incorrect attempt is never rolled back.
    if (!result.failed) return result.value
    checkAttempts(result.attempts)
    throw invalidOtp()
  }
}
