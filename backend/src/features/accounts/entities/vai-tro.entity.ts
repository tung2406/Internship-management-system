import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

export enum TenVaiTro {
  QUAN_TRI = 'QUAN_TRI',
  HR = 'HR',
  MENTOR = 'MENTOR',
  THUC_TAP_SINH = 'THUC_TAP_SINH',
}

@Entity('vai_tro')
export class VaiTro {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ name: 'ten_vai_tro', type: 'varchar', length: 150, unique: true })
  tenVaiTro!: string

  @Column({ name: 'mo_ta', type: 'varchar', length: 500, nullable: true })
  moTa!: string | null
}