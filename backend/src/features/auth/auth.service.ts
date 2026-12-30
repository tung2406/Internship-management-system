import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import { AccountStatus } from '../accounts/entities/account.entity'
import { LoginDto } from './dto/login.dto'

@Injectable()
export class AuthService {
  constructor(
    private readonly accounts: AccountsService,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginDto) {
    const account = await this.accounts.findForLogin(email)
    if (!account || !(await verifyPassword(password, account.passwordHash))) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.')
    }
    if (account.status !== AccountStatus.Active) {
      throw new ForbiddenException('Tài khoản đã bị khóa.')
    }

    const accountNo = String(account.id)
    const role = [account.role.name]
    const accessToken = await this.jwt.signAsync({ sub: accountNo, role })
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken)

    return {
      accessToken,
      user: { accountNo, email: account.email, role, exp },
    }
  }
}
