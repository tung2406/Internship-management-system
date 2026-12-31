import { Injectable, ServiceUnavailableException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

type MailContent =
  | { html: string; text: string }
  | { template_id: string; personalization: { email: string; data: Record<string, string | number> }[] }

@Injectable()
export class MailerSendProvider {
  constructor(private readonly config: ConfigService) {}

  ensureConfigured() {
    const apiKey = this.config.get<string>('MAILERSEND_API_KEY')?.trim()
    const email = this.config.get<string>('MAILERSEND_FROM_EMAIL')?.trim()
    const name = this.config.get<string>('MAILERSEND_FROM_NAME')?.trim()
    if (!apiKey || !email || !name) throw this.unavailable()
    return { apiKey, from: { email, name } }
  }

  async send(to: string, subject: string, content: MailContent) {
    const { apiKey, from } = this.ensureConfigured()
    try {
      const response = await fetch('https://api.mailersend.com/v1/email', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [{ email: to }], subject, ...content }),
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      })
      // MailerSend also returns 202 when the recipient is suppressed.
      await response.body?.cancel()
      if (response.status === 202 && response.headers.has('x-message-id') &&
          response.headers.get('x-send-paused') !== 'true') return
    } catch {
      // Never propagate the HTTP request, provider response or credentials.
    }
    throw this.unavailable()
  }

  private unavailable() {
    return new ServiceUnavailableException({
      statusCode: 503,
      code: 'MAIL_UNAVAILABLE',
      message: 'Tạm thời chưa thể gửi email. Vui lòng thử lại sau.',
    })
  }
}
