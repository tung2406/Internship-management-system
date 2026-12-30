import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'
import { VaiTro } from './vai-tro.entity'

export enum GioiTinh {
  NAM = 'NAM',
  NU = 'NU',
  KHAC = 'KHAC',
}

export enum TrangThaiTaiKhoan {
  HOAT_DONG = 'HOAT_DONG',
  KHOA = 'KHOA',
}

@Entity('tai_khoan')
export class TaiKhoan {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 150, unique: true })
  email!: string

  @Column({ name: 'mat_khau', type: 'varchar', length: 255 })
  matKhau!: string

  @Column({ name: 'ho_ten', type: 'varchar', length: 150 })
  hoTen!: string

  @Column({ name: 'so_dien_thoai', type: 'varchar', length: 15, nullable: true })
  soDienThoai!: string | null

  @Column({ name: 'ngay_sinh', type: 'date', nullable: true })
  ngaySinh!: string | null

  @Column({ name: 'gioi_tinh', type: 'varchar', length: 10, nullable: true })
  gioiTinh!: GioiTinh | null

  @Column({ name: 'so_can_cuoc', type: 'varchar', length: 20, unique: true, nullable: true })
  soCanCuoc!: string | null

  @Column({
    name: 'trang_thai',
    type: 'varchar',
    length: 20,
    default: TrangThaiTaiKhoan.HOAT_DONG,
  })
  trangThai!: TrangThaiTaiKhoan

  @CreateDateColumn({ name: 'ngay_tao', type: 'datetime' })
  ngayTao!: Date

  @Column({ name: 'id_vai_tro', type: 'int' })
  idVaiTro!: number

  @ManyToOne(() => VaiTro)
  @JoinColumn({ name: 'id_vai_tro' })
  vaiTro!: VaiTro
}