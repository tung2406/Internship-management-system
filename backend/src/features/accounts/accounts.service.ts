import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import * as bcrypt from 'bcrypt'
import { AccountsRepository } from './accounts.repository'
import { CreateAccountDto } from './dto/create-account.dto'
import { TrangThaiTaiKhoan } from './entities/tai-khoan.entity'

@Injectable()
export class AccountsService {
  constructor(private readonly accountsRepository: AccountsRepository) {}

  async createAccount(dto: CreateAccountDto) {
    // 1. Kiểm tra ngày sinh không vượt quá hôm nay
    if (dto.ngay_sinh && new Date(dto.ngay_sinh) > new Date()) {
      throw new BadRequestException('Ngày sinh không được sau hôm nay')
    }

    // 2. Kiểm tra vai trò có tồn tại không
    const vaiTro = await this.accountsRepository.findRoleById(dto.id_vai_tro)
    if (!vaiTro) {
      throw new NotFoundException(`Không tìm thấy vai trò với id = ${dto.id_vai_tro}`)
    }

    // 3. Kiểm tra trùng email
    const existedEmail = await this.accountsRepository.findAccountByEmail(dto.email)
    if (existedEmail) {
      throw new ConflictException('Email đã tồn tại trong hệ thống')
    }

    // 4. Kiểm tra trùng số căn cước (nếu có nhập)
    if (dto.so_can_cuoc) {
      const existedCccd = await this.accountsRepository.findAccountByCitizenId(dto.so_can_cuoc)
      if (existedCccd) {
        throw new ConflictException('Số căn cước đã tồn tại trong hệ thống')
      }
    }

    // 5. Hash mật khẩu và lưu
    const hashedPassword = await bcrypt.hash(dto.mat_khau, 10)

    const newAccount = {
      email: dto.email,
      matKhau: hashedPassword,
      hoTen: dto.ho_ten,
      soDienThoai: dto.so_dien_thoai ?? null,
      ngaySinh: dto.ngay_sinh ?? null,
      gioiTinh: dto.gioi_tinh ?? null,
      soCanCuoc: dto.so_can_cuoc ?? null,
      trangThai: TrangThaiTaiKhoan.HOAT_DONG,
      idVaiTro: vaiTro.id,
    }
    const saved = await this.accountsRepository.createAccount(newAccount)

    // 6. Trả về kết quả, loại bỏ matKhau
    const { matKhau: _, ...result } = saved
    return {
      ...result,
      vaiTro,
    }
  }
}