import { Body, Controller, Get, Header, Post, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard, Roles, RolesGuard } from '../auth'
import { AccountsService } from './accounts.service'
import { CreateAccountDto } from './dto/create-account.dto'
import { ListAccountsDto } from './dto/list-accounts.dto'

@Controller('accounts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('QUAN_TRI')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  list(@Query() query: ListAccountsDto) {
    return this.accounts.list(query)
  }

  @Post()
  create(@Body() input: CreateAccountDto) {
    const { role, ...account } = input
    return this.accounts.createForRole(account, role)
  }
}
