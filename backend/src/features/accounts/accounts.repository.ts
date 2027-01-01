import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { MANAGED_ROLES, type ManagedRole } from './account-roles'
import type { ListAccountsDto } from './dto/list-accounts.dto'
import { Account } from './entities/account.entity'

const SORT_COLUMNS: Record<ListAccountsDto['sortBy'], string> = {
  fullName: 'account.fullName',
  email: 'account.email',
  role: 'role.name',
  status: 'account.status',
  createdAt: 'account.createdAt',
}

interface AccountRow extends Pick<Account, 'id' | 'fullName' | 'email' | 'identityNumber' | 'status' | 'createdAt'> {
  role: ManagedRole
}

interface AccountGroup {
  role: ManagedRole
  status: Account['status']
  count: number | string
}

@Injectable()
export class AccountsRepository {
  constructor(@InjectRepository(Account) private readonly accounts: Repository<Account>) {}

  async findAvatarFileName(id: number) {
    const account = await this.accounts.findOne({ where: { id }, select: { id: true, avatarFileName: true } })
    if (!account) throw new NotFoundException('Tài khoản không tồn tại.')
    return account.avatarFileName
  }

  swapAvatarFileName(id: number, name: string) {
    return this.accounts.manager.transaction(async manager => {
      const repository = manager.getRepository(Account)
      const current = await repository.findOne({
        where: { id }, select: { id: true, avatarFileName: true }, lock: { mode: 'pessimistic_write' },
      })
      if (!current) throw new NotFoundException('Tài khoản không tồn tại.')
      await repository.update(id, { avatarFileName: name })
      return current.avatarFileName
    })
  }

  isAvatarReferenced(name: string) {
    return this.accounts.manager.transaction(async manager => {
      const row = await manager.getRepository(Account).findOne({
        where: { avatarFileName: name }, select: { id: true }, lock: { mode: 'pessimistic_write' },
      })
      return row !== null
    })
  }

  async findPage({ q, roles, statuses, page, pageSize, sortBy, sortOrder }: ListAccountsDto) {
    const base = this.accounts.createQueryBuilder('account')
      .innerJoin('account.role', 'role')
      .where('role.name IN (:...managedRoles)', { managedRoles: MANAGED_ROLES })
    if (q) {
      base.andWhere("(account.fullName LIKE :search ESCAPE '=' OR account.email LIKE :search ESCAPE '=')", {
        search: `%${q.replace(/[=%_]/g, '=$&')}%`,
      })
    }

    const rows = base.clone()
      .select('account.id', 'id')
      .addSelect('account.fullName', 'fullName')
      .addSelect('account.email', 'email')
      .addSelect('account.identityNumber', 'identityNumber')
      .addSelect('role.name', 'role')
      .addSelect('account.status', 'status')
      .addSelect('account.createdAt', 'createdAt')
    if (roles?.length) rows.andWhere('role.name IN (:...roles)', { roles })
    if (statuses?.length) rows.andWhere('account.status IN (:...statuses)', { statuses })

    // Giữ đủ các nhóm để tính số lượng cho cả lựa chọn chưa được chọn.
    const groups = base.select('role.name', 'role')
      .addSelect('account.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('role.name')
      .addGroupBy('account.status')

    const [items, counts] = await Promise.all([
      rows.orderBy(SORT_COLUMNS[sortBy], sortOrder === 'asc' ? 'ASC' : 'DESC')
        .addOrderBy('account.id', 'DESC')
        .offset((page - 1) * pageSize).limit(pageSize)
        .getRawMany<AccountRow>(),
      groups.getRawMany<AccountGroup>(),
    ])
    return { items, counts }
  }
}
