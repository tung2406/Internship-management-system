import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('phong_ban')
export class Department {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ name: 'ma_phong_ban', length: 20, unique: true })
  code!: string

  @Column({ name: 'ten_phong_ban', length: 150, unique: true })
  name!: string

  @Column({ name: 'mo_ta', type: 'varchar', length: 500, nullable: true })
  description!: string | null
}
