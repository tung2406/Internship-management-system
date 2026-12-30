import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { isEmail, minLength } from 'class-validator'
import { QueryFailedError, Repository } from 'typeorm'
import { hashPassword } from '../../shared/password'
import type { RoleName } from '../auth/auth-user'
import type { LoginSession } from '../auth/entities/login-session.entity'
import { Account } from './entities/account.entity'
import { Role } from './entities/role.entity'

type CreatableRoleName = Exclude<RoleName, 'QUAN_TRI'>

type AccountInput = {
  email: string
  password: string
  fullName: string
  phoneNumber?: string
  dateOfBirth?: string
  gender?: Account['gender']
  identityNumber?: string
}

@Injectable()
export class AccountsService implements OnModuleInit {
  constructor(
    @InjectRepository(Account) private readonly accounts: Repository<Account>,
    @InjectRepository(Role) private readonly roles: Repository<Role>,
    private readonly config: ConfigService,
  ) {}

  findById(id: number) {
    return this.accounts.findOne({ where: { id }, relations: { role: true } })
  }

  findByEmail(email: string) {
    return this.accounts.findOneBy({ email })
  }

  findForLogin(email: string) {
    return this.accounts.findOne({
      where: { email },
      select: { id: true, email: true, passwordHash: true, status: true },
      relations: { role: true },
    })
  }

  findSessionWithAccount(accountId: number, sessionId: string, sessions: Repository<LoginSession>) {
    return sessions.findOne({
      where: { id: sessionId, accountId },
      select: {
        id: true,
        expiresAt: true,
        revokedAt: true,
        account: { id: true, email: true, status: true, role: { name: true } },
      },
      relations: { account: { role: true } },
    })
  }

  findRoleByName(name: string) {
    return this.roles.findOneBy({ name })
  }

  async create(input: AccountInput & { roleId: number }) {
    const passwordHash = await hashPassword(input.password)
    const account = await this.accounts.save({
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phoneNumber: input.phoneNumber,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      identityNumber: input.identityNumber,
      roleId: input.roleId,
    })
    return this.findById(account.id)
  }

  // Tạo tài khoản với vai trò được chọn; hồ sơ nghiệp vụ được xử lý riêng.
  async createForRole(input: AccountInput, roleName: CreatableRoleName) {
    if (input.dateOfBirth && new Date(`${input.dateOfBirth}T00:00:00`) > new Date()) {
      throw new BadRequestException('Ngày sinh không được sau hôm nay.')
    }
    if (await this.findByEmail(input.email)) {
      throw new ConflictException('Email đã được sử dụng.')
    }

    const role = await this.findRoleByName(roleName)
    if (!role) {
      throw new ServiceUnavailableException('Tạm thời chưa thể tạo tài khoản.')
    }

    try {
      await this.create({ ...input, roleId: role.id })
    } catch (error) {
      if (error instanceof QueryFailedError && error.driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('Email hoặc số căn cước đã được sử dụng.')
      }
      throw error
    }

    return { message: 'Tạo tài khoản thành công.' }
  }

  async onModuleInit() {
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim()
    const password = this.config.get<string>('ADMIN_PASSWORD')
    if (!email && !password) return

    const role = await this.findRoleByName('QUAN_TRI')
    if (!role) {
      throw new Error('Missing QUAN_TRI role. Run the SeedDefaultRoles migration first.')
    }
    if (await this.accounts.existsBy({ roleId: role.id })) return

    if (!email || !isEmail(email) || email.length > 150 || !password || !minLength(password, 6)) {
      throw new Error('Set a valid ADMIN_EMAIL and an ADMIN_PASSWORD of at least 6 characters.')
    }
    if (await this.findByEmail(email)) {
      throw new Error('ADMIN_EMAIL is already used by another account.')
    }

    await this.create({ email, password, fullName: 'Quản trị viên', roleId: role.id })
  }
}
