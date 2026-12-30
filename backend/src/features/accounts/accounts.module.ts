import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccountsService } from './accounts.service'
import { Account } from './entities/account.entity'
import { Role } from './entities/role.entity'

@Module({
  imports: [TypeOrmModule.forFeature([Account, Role])],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
