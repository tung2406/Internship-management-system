import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm'
import type { OtpPurpose } from '../dto/otp.dto'

@Entity('ma_xac_thuc')
@Index(['email', 'purpose'])
export class OtpCode {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'email', length: 150 })
  email!: string

  @Column({ name: 'muc_dich', length: 20 })
  purpose!: OtpPurpose

  @Column({
    name: 'ma_hash',
    length: 255,
    charset: 'ascii',
    collation: 'ascii_bin',
    select: false,
  })
  codeHash!: string

  @Column({ name: 'so_lan_sai', type: 'int', default: 0 })
  attempts!: number

  @Column({ name: 'ngay_tao', type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date

  @Column({ name: 'ngay_het_han', type: 'datetime' })
  expiresAt!: Date

  @Column({ name: 'ngay_su_dung', type: 'datetime', nullable: true })
  usedAt!: Date | null
}
