import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('vai_tro')
export class Role {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ name: 'ten_vai_tro', length: 150, unique: true })
  name!: string

  @Column({ name: 'mo_ta', type: 'varchar', length: 500, nullable: true })
  description!: string | null
}
