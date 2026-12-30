// API tạo tài khoản cho các vai trò nghiệp vụ, chỉ dành cho quản trị viên.
import { Body, Controller, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard, Roles, RolesGuard } from '../auth'
import { AccountsService } from './accounts.service'
import { CreateAccountDto } from './dto/create-account.dto'

@Controller('accounts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('QUAN_TRI')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Post()
  create(@Body() input: CreateAccountDto) {
    const { role, ...account } = input
    return this.accounts.createForRole(account, role)
  }
}
