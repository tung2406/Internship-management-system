import { Transform, Type } from 'class-transformer'
import { ArrayNotEmpty, IsArray, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { InternshipProgramStatus } from '../entities/internship-program.entity'

function queryValues(value: unknown): unknown[] | undefined {
  if (value === undefined) return undefined
  return Array.isArray(value) ? value : [value]
}

export class ListInternshipProgramsDto {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string

  @Transform(({ value }: { value: unknown }) => {
    const values = queryValues(value)
    return values && [...new Set(values.map(item => typeof item === 'string' ? item.trim() : item))]
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(InternshipProgramStatus, { each: true })
  statuses?: InternshipProgramStatus[]

  @Transform(({ value }: { value: unknown }) => {
    const values = queryValues(value)
    return values && [...new Set(values.map(item =>
      typeof item === 'string' && item.trim() !== '' ? Number(item) : item,
    ))]
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(2147483647, { each: true })
  departmentIds?: number[]

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(Math.floor(Number.MAX_SAFE_INTEGER / 100))
  page = 1

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 10
}
