import { Transform } from 'class-transformer'
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, Validate } from 'class-validator'
import { InternshipProgramStatus } from '../entities/internship-program.entity'
import { ProgramEndDateValidator, ProgramStartDateValidator } from '../validators/program-dates.validator'

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value

export class CreateInternshipProgramDto {
  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Mã chương trình không được để trống.' })
  @MaxLength(20)
  code!: string

  @IsInt()
  @Min(1)
  @Max(2147483647)
  departmentId!: number

  @Transform(trimText)
  @IsString()
  @IsNotEmpty({ message: 'Tên chương trình không được để trống.' })
  @MaxLength(200)
  name!: string

  @IsInt()
  @Min(1)
  @Max(4294967295)
  studentCapacity!: number

  @Validate(ProgramStartDateValidator)
  startDate!: string

  @Validate(ProgramEndDateValidator)
  endDate!: string

  @IsIn([InternshipProgramStatus.Draft, InternshipProgramStatus.Receiving], {
    message: 'Khi tạo chỉ được chọn Nháp (NHAP) hoặc Tiếp nhận (TIEP_NHAN).',
  })
  status!: InternshipProgramStatus.Draft | InternshipProgramStatus.Receiving

  @Transform(trimText)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null
}
