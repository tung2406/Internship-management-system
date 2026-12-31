import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { createTransport } from 'nodemailer'
import { getFrontendOrigins } from './guards/origin.guard'

@Injectable()
export class PasswordResetMailer {
  private readonly transport
  private readonly from: string | undefined
  private readonly origin: string

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST')?.trim()
    const port = Number(config.get<string>('SMTP_PORT') || 587)
    const user = config.get<string>('SMTP_USER')?.trim()
    const pass = config.get<string>('SMTP_PASSWORD')
    const production = config.get<string>('NODE_ENV') === 'production'
    this.from = config.get<string>('SMTP_FROM')?.trim()
    this.origin = getFrontendOrigins(config)[0]

    if (!host || !this.from || !!user !== !!pass) return
    if (!Number.isInteger(port) || port < 1 || port > 65535) return
    if (!URL.canParse(this.origin) || !/^https?:\/\//.test(this.origin)) return
    if (production && !this.origin.startsWith('https://')) return

    this.transport = createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: !!user || production,
      auth: user && pass ? { user, pass } : undefined,
    })
  }

  isConfigured() {
    return !!this.transport
  }

  ensureConfigured() {
    if (!this.transport) {
      throw new ServiceUnavailableException('Tạm thời chưa thể gửi email.')
    }
    return this.transport
  }

  async send(email: string, token: string, minutes: number) {
    const link = new URL('/reset-password', this.origin)
    // Keep the token out of HTTP requests for the frontend page.
    link.hash = `token=${token}`
    const intro = `Liên kết đặt lại mật khẩu Edunera có hiệu lực trong ${minutes} phút và chỉ dùng được một lần.`
    const note = 'Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.'
    await this.ensureConfigured().sendMail({
      from: this.from,
      to: { address: email, name: '' },
      subject: 'Đặt lại mật khẩu Edunera',
      text: [intro, link.href, note].join('\n\n'),
      html: `<p>${intro}</p><p><a href="${link.href}">Đặt lại mật khẩu</a></p><p>${note}</p>`,
    })
  }

  async sendOtp(
    email: string,
    code: string,
    minutes: number,
    purpose: 'register' | 'forgot-password',
  ) {
    const register = purpose === 'register'
    const intro = register
      ? `Mã xác thực đăng ký Edunera của bạn là ${code}. Mã có hiệu lực trong ${minutes} phút.`
      : `Mã xác thực đặt lại mật khẩu Edunera của bạn là ${code}. Mã có hiệu lực trong ${minutes} phút và chỉ dùng được một lần.`
    const note = register
      ? 'Nếu bạn không yêu cầu đăng ký tài khoản, hãy bỏ qua email này.'
      : 'Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.'
    await this.ensureConfigured().sendMail({
      from: this.from,
      to: { address: email, name: '' },
      subject: register ? 'Xác thực đăng ký Edunera' : 'Đặt lại mật khẩu Edunera',
      text: [intro, note].join('\n\n'),
      html: `<p>${intro}</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p><p>${note}</p>`,
    })
  }
}
