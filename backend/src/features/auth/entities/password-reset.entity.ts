import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm'
import { Account } from '../../accounts/entities/account.entity'

@Entity('dat_lai_mat_khau')
export class PasswordReset {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id!: string

  @Column({ name: 'id_tai_khoan' })
  accountId!: number

  @ManyToOne(() => Account, { nullable: false })
  @JoinColumn({ name: 'id_tai_khoan' })
  account!: Account

  @Column({
    name: 'token_hash',
    length: 255,
    charset: 'ascii',
    collation: 'ascii_bin',
    unique: true,
    select: false,
  })
  tokenHash!: string

  @Column({ name: 'ngay_tao', type: 'datetime', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date

  @Column({ name: 'ngay_het_han', type: 'datetime' })
  expiresAt!: Date

  @Column({ name: 'ngay_su_dung', type: 'datetime', nullable: true })
  usedAt!: Date | null
}
