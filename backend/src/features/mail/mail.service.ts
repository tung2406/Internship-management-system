import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { type MailData, type MailTemplate, mailTemplates, renderMail } from './mail.templates'
import { MailerSendProvider } from './mailersend.provider'

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name)

  constructor(
    private readonly provider: MailerSendProvider,
    private readonly config: ConfigService,
  ) {}

  ensureConfigured() {
    this.provider.ensureConfigured()
  }

  async send(email: string, template: MailTemplate, data: MailData) {
    const { id, title } = mailTemplates[template]
    const templateId = this.config.get<string>(id)?.trim()
    const content = templateId
      ? { template_id: templateId, personalization: [{ email, data }] }
      : renderMail(template, data, this.config.get<string>('FRONTEND_ORIGIN'))
    await this.provider.send(email, `${title} | Edunera`, content)
  }

  // A notification failure must not undo an already committed account change.
  notify(
    email: string,
    template: 'register-success' | 'reset-success' | 'change-password-success' | 'new-login',
    fullName: string,
  ) {
    void this.send(email, template, { fullName }).catch(() => {
      this.logger.warn(`Không thể gửi email thông báo (${template}).`)
    })
  }
}
