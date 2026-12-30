import { Injectable, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { authFields } from '../../shared/auth-validation'
import { hashPassword } from '../../shared/password'
import type { LoginSession } from '../auth/entities/login-session.entity'
import { Account } from './entities/account.entity'
import { Role } from './entities/role.entity'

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

  async create(input: {
    email: string
    password: string
    fullName: string
    phoneNumber?: string
    dateOfBirth?: string
    gender?: Account['gender']
    identityNumber?: string
    roleId: number
  }) {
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
