import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

export enum InternshipProgramStatus {
  Draft = 'NHAP',
  Receiving = 'TIEP_NHAN',
  Started = 'BAT_DAU',
  Ended = 'DA_KET_THUC',
  Cancelled = 'HUY',
}

@Entity('chuong_trinh_thuc_tap')
export class InternshipProgram {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ name: 'ma_chuong_trinh', length: 20, unique: true })
  code!: string

  @Column({ name: 'id_phong_ban' })
  departmentId!: number

  @Column({ name: 'ten_chuong_trinh', length: 200 })
  name!: string

  @Column({ name: 'so_sv_toi_da', type: 'int', unsigned: true })
  studentCapacity!: number

  @Column({ name: 'mo_ta', type: 'varchar', length: 500, nullable: true })
  description!: string | null

  @Column({ name: 'trang_thai', length: 20, default: InternshipProgramStatus.Draft })
  status!: InternshipProgramStatus

  @Column({ name: 'ngay_bat_dau', type: 'date' })
  startDate!: string

  @Column({ name: 'ngay_ket_thuc', type: 'date' })
  endDate!: string
}
