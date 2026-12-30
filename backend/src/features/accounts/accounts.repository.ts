import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { TaiKhoan } from './entities/tai-khoan.entity'
import { VaiTro } from './entities/vai-tro.entity'

export type CreateAccountData = Pick<
  TaiKhoan,
  | 'email'
  | 'matKhau'
  | 'hoTen'
  | 'soDienThoai'
  | 'ngaySinh'
  | 'gioiTinh'
  | 'soCanCuoc'
  | 'trangThai'
  | 'idVaiTro'
>

@Injectable()
export class AccountsRepository {
  constructor(
    @InjectRepository(TaiKhoan)
    private readonly taiKhoanRepo: Repository<TaiKhoan>,
    @InjectRepository(VaiTro)
    private readonly vaiTroRepo: Repository<VaiTro>,
  ) {}

  findRoleById(id: number): Promise<VaiTro | null> {
    return this.vaiTroRepo.findOne({ where: { id } })
  }

  findAccountByEmail(email: string): Promise<TaiKhoan | null> {
    return this.taiKhoanRepo.findOne({ where: { email } })
  }

  findAccountByCitizenId(soCanCuoc: string): Promise<TaiKhoan | null> {
    return this.taiKhoanRepo.findOne({ where: { soCanCuoc } })
  }

  createAccount(data: CreateAccountData): Promise<TaiKhoan> {
    return this.taiKhoanRepo.save(this.taiKhoanRepo.create(data))
  }
}
