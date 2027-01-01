// Feature hồ sơ đọc thông tin tài khoản hiện tại và dữ liệu liên quan theo vai trò.
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from '../auth'
import { Account } from '../accounts/entities/account.entity'
import { ProfileController } from './profile.controller'
import { ProfileService } from './profile.service'
import { AccountsModule } from '../accounts/accounts.module'

@Module({
  imports: [AuthModule, AccountsModule, TypeOrmModule.forFeature([Account])],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class ProfileModule {}
