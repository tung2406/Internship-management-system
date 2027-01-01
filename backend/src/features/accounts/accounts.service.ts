import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, Repository } from 'typeorm'
import { authFields } from '../../shared/auth-validation'
import { maskIdentityNumber } from '../../shared/mask-identity-number'
import { hashPassword } from '../../shared/password'
import type { LoginSession } from '../auth/entities/login-session.entity'
import type { ManagedRole } from './account-roles'
import { AccountsRepository } from './accounts.repository'
import type { ListAccountsDto } from './dto/list-accounts.dto'
import { Account, AccountStatus } from './entities/account.entity'
import { Role } from './entities/role.entity'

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
    private readonly accountsRepository: AccountsRepository,
  ) {}

  async list(query: ListAccountsDto) {
    const { items, counts } = await this.accountsRepository.findPage(query)
    const roleCounts: Record<ManagedRole, number> = { HR: 0, MENTOR: 0, THUC_TAP_SINH: 0 }
    const statusCounts: Record<AccountStatus, number> = { [AccountStatus.Active]: 0, [AccountStatus.Locked]: 0 }
    let total = 0

    for (const { role, status, count } of counts) {
      const matchesRole = !query.roles?.length || query.roles.includes(role)
      const matchesStatus = !query.statuses?.length || query.statuses.includes(status)
      const size = Number(count)
      // Mỗi bộ lọc chỉ phụ thuộc vào từ khóa và bộ lọc còn lại.
      if (matchesStatus) roleCounts[role] += size
      if (matchesRole) statusCounts[status] += size
      if (matchesRole && matchesStatus) total += size
    }

    return {
      items: items.map(({ id, fullName, email, identityNumber, role, status, createdAt }) => ({
        id, fullName, email, identityNumber: maskIdentityNumber(identityNumber), role, status, createdAt,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
      roleCounts,
      statusCounts,
    }
  }

  findById(id: number) {
    return this.accounts.findOne({ where: { id }, relations: { role: true } })
  }

  findByEmail(email: string) {
    return this.accounts.findOneBy({ email })
  }

  hasIdentityNumber(identityNumber: string) {
    return this.accounts.existsBy({ identityNumber })
  }

  findForLogin(email: string) {
    return this.accounts.findOne({
      where: { email },
      select: { id: true, email: true, passwordHash: true, status: true },
      relations: { role: true },
    })
  }

  findForPasswordChange(id: number) {
    return this.accounts.findOne({
      where: { id, status: AccountStatus.Active },
      select: { id: true, email: true, fullName: true, passwordHash: true },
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

  findRoleByName(name: string, repository = this.roles) {
    return repository.findOneBy({ name })
  }

  async create({ password, ...input }: AccountInput & { roleId: number }) {
    const passwordHash = await hashPassword(password)
    const account = await this.saveAccount({ ...input, passwordHash })
    return this.findById(account.id)
  }

  saveAccount(
    input: Omit<AccountInput, 'password'> & { roleId: number; passwordHash: string },
    repository = this.accounts,
  ) {
    return repository.save({
      email: input.email,
      passwordHash: input.passwordHash,
      fullName: input.fullName,
      phoneNumber: input.phoneNumber,
      dateOfBirth: input.dateOfBirth,
      gender: input.gender,
      identityNumber: input.identityNumber,
      roleId: input.roleId,
    })
  }

  // Tạo tài khoản với vai trò được chọn; hồ sơ nghiệp vụ được xử lý riêng.
  async createForRole(input: AccountInput, roleName: ManagedRole) {
    if (input.dateOfBirth != null) {
      const date = authFields.dateOfBirth.safeParse(input.dateOfBirth)
      if (!date.success) throw new BadRequestException(date.error.issues[0].message)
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

    const adminEmail = authFields.email.safeParse(email)
    const adminPassword = authFields.newPassword.safeParse(password)
    if (!adminEmail.success) throw new Error(`ADMIN_EMAIL: ${adminEmail.error.issues[0].message}`)
    if (!adminPassword.success) throw new Error(`ADMIN_PASSWORD: ${adminPassword.error.issues[0].message}`)
    if (await this.findByEmail(adminEmail.data)) {
      throw new Error('ADMIN_EMAIL is already used by another account.')
    }

    await this.create({
      email: adminEmail.data,
      password: adminPassword.data,
      fullName: 'Quản trị viên',
      roleId: role.id,
    })
  }
}
