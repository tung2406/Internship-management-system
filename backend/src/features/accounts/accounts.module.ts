import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { StorageModule } from '../../shared/storage/storage.module'
import { AccountsRepository } from './accounts.repository'
import { AccountsService } from './accounts.service'
import { Account } from './entities/account.entity'
import { Role } from './entities/role.entity'
import { AvatarService } from './avatar/avatar.service'

@Module({
  imports: [TypeOrmModule.forFeature([Account, Role]), StorageModule],
  providers: [AccountsService, AccountsRepository, AvatarService],
  exports: [AccountsService, AvatarService],
})
export class AccountsModule {}
