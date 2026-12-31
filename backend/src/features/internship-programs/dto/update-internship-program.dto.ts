import { Transform } from 'class-transformer'
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, Validate, ValidateIf } from 'class-validator'
import { InternshipProgramStatus } from '../entities/internship-program.entity'
import { ProgramDateValidator } from '../validators/program-dates.validator'

const trimText = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value
const supplied = (_object: unknown, value: unknown) => value !== undefined

export class UpdateInternshipProgramDto {
  @Transform(trimText)
  @ValidateIf(supplied)
  @IsString()
  @IsNotEmpty({ message: 'Mã chương trình không được để trống.' })
  @MaxLength(20)
  code?: string

  @Transform(trimText)
  @ValidateIf(supplied)
  @IsString()
  @IsNotEmpty({ message: 'Tên chương trình không được để trống.' })
  @MaxLength(200)
  name?: string

  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null

  @ValidateIf(supplied)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  departmentId?: number

  @ValidateIf(supplied)
  @IsInt()
  @Min(1)
  @Max(4294967295)
  studentCapacity?: number

  @ValidateIf(supplied)
  @Validate(ProgramDateValidator)
  startDate?: string

  @ValidateIf(supplied)
  @Validate(ProgramDateValidator)
  endDate?: string

  @ValidateIf(supplied)
  @IsEnum(InternshipProgramStatus)
  status?: InternshipProgramStatus
}
