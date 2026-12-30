import { Module } from '@nestjs/common'
import { AuthModule } from '../auth'
import { AccountsModule } from './accounts.module'
import { AccountsController } from './accounts.controller'

@Module({
  imports: [AccountsModule, AuthModule],
  controllers: [AccountsController],
})
export class AccountsApiModule {}
