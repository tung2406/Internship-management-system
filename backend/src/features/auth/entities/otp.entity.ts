import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'
import { Account } from '../../accounts/entities/account.entity'
import type { OtpPurpose } from '../dto/otp.dto'
import type { RegisterDto } from '../dto/register.dto'

export type PendingRegistration = Omit<RegisterDto, 'password' | 'email'> & { passwordHash: string }

@Entity('xac_thuc_otp')
@Index(['emailKey', 'purpose'], { unique: true })
export class Otp {
  @PrimaryColumn({ name: 'id_yeu_cau', type: 'char', length: 36 })
  requestId!: string

  @Column({ length: 150 })
  email!: string

  @Column({ name: 'khoa_email', length: 255, collation: 'utf8mb4_bin' })
  emailKey!: string

  @Column({ name: 'muc_dich', type: 'varchar', length: 20 })
  purpose!: OtpPurpose

  @Column({ name: 'id_tai_khoan', type: 'int', nullable: true })
  accountId!: number | null

  @ManyToOne(() => Account, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_tai_khoan' })
  account!: Account | null

  @Column({ name: 'phien_ban_mat_khau', type: 'char', length: 64, nullable: true })
  passwordVersion!: string | null

  @Column({ name: 'ghi_nho', default: false })
  rememberMe!: boolean

  @Column({ name: 'dang_ky', type: 'json', nullable: true })
  registration!: PendingRegistration | null

  @Column({ name: 'otp_hash', type: 'char', length: 64, nullable: true })
  codeHash!: string | null

  @Column({ name: 'so_lan_sai', type: 'tinyint', unsigned: true, default: 0 })
  attempts!: number

  @Column({ name: 'so_lan_gui_lai', type: 'tinyint', unsigned: true, default: 0 })
  resends!: number

  @Column({ name: 'gui_luc', type: 'datetime', precision: 3 })
  sentAt!: Date

  @Index()
  @Column({ name: 'het_han_luc', type: 'datetime', precision: 3 })
  expiresAt!: Date
}
