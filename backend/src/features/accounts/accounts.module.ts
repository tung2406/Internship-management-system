import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AccountsController } from './accounts.controller'
import { AccountsRepository } from './accounts.repository'
import { AccountsService } from './accounts.service'
import { TaiKhoan } from './entities/tai-khoan.entity'
import { VaiTro } from './entities/vai-tro.entity'

@Module({
  imports: [TypeOrmModule.forFeature([TaiKhoan, VaiTro])],
  controllers: [AccountsController],
  providers: [AccountsRepository, AccountsService],
  exports: [TypeOrmModule, AccountsService], // Export để AuthModule dùng lại
})
export class AccountsModule {}