import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { Role } from './role.entity'

export enum AccountStatus {
  Active = 'HOAT_DONG',
  Locked = 'KHOA',
}

@Entity('tai_khoan')
export class Account {
  @Column({ name: 'avt_url', type: 'varchar', length: 255, nullable: true, select: false })
  avatarFileName!: string | null

  @PrimaryGeneratedColumn()
  id!: number

  @Column({ length: 150, unique: true })
  email!: string

  @Column({ name: 'mat_khau', length: 255, select: false })
  passwordHash!: string

  @Column({ name: 'ho_ten', length: 150 })
  fullName!: string

  @Column({ name: 'so_dien_thoai', type: 'varchar', length: 15, nullable: true })
  phoneNumber!: string | null

  @Column({ name: 'ngay_sinh', type: 'date', nullable: true })
  dateOfBirth!: string | null

  @Column({ name: 'gioi_tinh', type: 'varchar', length: 10, nullable: true })
  gender!: 'NAM' | 'NU' | 'KHAC' | null

  @Column({ name: 'so_can_cuoc', type: 'varchar', length: 20, nullable: true, unique: true })
  identityNumber!: string | null

  @Column({ name: 'trang_thai', type: 'varchar', length: 20, default: AccountStatus.Active })
  status!: AccountStatus

  @Column({ name: 'ngay_tao', type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date

  @Column({ name: 'id_vai_tro' })
  roleId!: number

  @ManyToOne(() => Role, { nullable: false })
  @JoinColumn({ name: 'id_vai_tro' })
  role!: Role
}
