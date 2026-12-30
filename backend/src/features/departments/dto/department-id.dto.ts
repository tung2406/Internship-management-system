import { Type } from 'class-transformer'
import { IsInt, Max, Min } from 'class-validator'

export class DepartmentIdDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number
}
