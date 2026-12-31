import { Module } from '@nestjs/common'
import { MailService } from './mail.service'
import { MailerSendProvider } from './mailersend.provider'

@Module({
  providers: [MailerSendProvider, MailService],
  exports: [MailService],
})
export class MailModule {}
