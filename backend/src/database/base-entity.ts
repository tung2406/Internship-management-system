import { CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

export abstract class BaseEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @CreateDateColumn({
    name: 'ngay_tao',
    type: 'datetime',
    precision: 0,
    default: () => 'CURRENT_TIMESTAMP',
    update: false,
  })
  createdAt!: Date

  @UpdateDateColumn({
    name: 'ngay_cap_nhat',
    type: 'datetime',
    precision: 0,
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt!: Date
}
