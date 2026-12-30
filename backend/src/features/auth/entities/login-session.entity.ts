import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm'
import { Account } from '../../accounts/entities/account.entity'

@Entity('phien_dang_nhap')
export class LoginSession {
  @PrimaryColumn({ type: 'char', length: 36 })
  id!: string

  @Column({ name: 'id_tai_khoan' })
  accountId!: number

  @ManyToOne(() => Account, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_tai_khoan' })
  account!: Account

  @Column({ name: 'ma_refresh_token', type: 'char', length: 36, nullable: true })
  refreshTokenId!: string | null

  @Column({ name: 'het_han_luc', type: 'datetime' })
  expiresAt!: Date

  @Column({ name: 'thu_hoi_luc', type: 'datetime', nullable: true })
  revokedAt!: Date | null
}
