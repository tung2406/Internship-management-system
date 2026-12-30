import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { hashPassword, verifyPassword } from '../../shared/password'
import { AccountsService } from '../accounts/accounts.service'
import { AccountStatus } from '../accounts/entities/account.entity'
import { LoginDto, loginEmailKey } from './dto/login.dto'

@Injectable()
export class AuthService {
  // Run bcrypt for unknown emails too, using a hash generated once per service.
  private readonly dummyHash = hashPassword('')

  constructor(
    private readonly accounts: AccountsService,
    private readonly jwt: JwtService,
  ) {}

  async login({ email, password }: LoginDto) {
    const candidate = await this.accounts.findForLogin(email)
    // MySQL can match different accents. Require the same email key as the limiter.
    const account =
      candidate && loginEmailKey(candidate.email) === loginEmailKey(email) ? candidate : null
    const passwordHash = account?.passwordHash ?? (await this.dummyHash)
    const matches = await verifyPassword(password, passwordHash)
    if (!account || !matches) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.')
    }
    if (account.status !== AccountStatus.Active) {
      throw new ForbiddenException('Tài khoản đã bị khóa.')
    }

    const roleName = account.role?.name?.trim()
    if (!roleName) {
      throw new ForbiddenException('Tài khoản chưa được cấp vai trò.')
    }

    const accountNo = String(account.id)
    const role = [roleName]
    const accessToken = await this.jwt.signAsync({ sub: accountNo, role })
    const { exp } = this.jwt.decode<{ exp: number }>(accessToken)

    return {
      accessToken,
      user: { accountNo, email: account.email, role, exp },
    }
  }
}
