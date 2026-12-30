import { Body, Controller, Post } from '@nestjs/common'
import { AccountsService } from './accounts.service'
import { CreateAccountDto } from './dto/create-account.dto'

@Controller('admin/accounts') // Kết hợp global prefix 'api' => POST /api/admin/accounts
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  // Demo only: add JWT and role guards before exposing this route beyond local development.
  @Post()
  create(@Body() dto: CreateAccountDto) {
    return this.accountsService.createAccount(dto)
  }
}
