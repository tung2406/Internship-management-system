import { Column, Entity } from 'typeorm'
import { BaseEntity } from '../../../database/base-entity'

@Entity('vai_tro')
export class Role extends BaseEntity {
  @Column({ name: 'ten_vai_tro', length: 150, unique: true })
  name!: string

  @Column({ name: 'mo_ta', type: 'varchar', length: 500, nullable: true })
  description!: string | null
}
