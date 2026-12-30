import { Transform } from 'class-transformer'
import { IsNotEmpty, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator'

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value

export class UpdateDepartmentDto {
  @Transform(trimText)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty({ message: 'Mã phòng ban không được để trống.' })
  @MaxLength(20)
  code?: string

  @Transform(trimText)
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty({ message: 'Tên phòng ban không được để trống.' })
  @MaxLength(150)
  name?: string

  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null
}
