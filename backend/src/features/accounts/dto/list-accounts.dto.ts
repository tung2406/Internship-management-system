import { Transform, Type } from 'class-transformer'
import { ArrayNotEmpty, IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { MANAGED_ROLES, type ManagedRole } from '../account-roles'
import { AccountStatus } from '../entities/account.entity'

const SORT_FIELDS = ['fullName', 'email', 'role', 'status', 'createdAt'] as const
const MAX_PAGE_SIZE = 100

function filterValues({ value }: { value: unknown }) {
  const values = Array.isArray(value) ? value : [value]
  return [...new Set(values.map(item => typeof item === 'string' ? item.trim() : item))]
}

export class ListAccountsDto {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string

  @Transform(filterValues)
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(MANAGED_ROLES, { each: true })
  roles?: ManagedRole[]

  @Transform(filterValues)
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(AccountStatus, { each: true })
  statuses?: AccountStatus[]

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(Math.floor(Number.MAX_SAFE_INTEGER / MAX_PAGE_SIZE))
  page = 1

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  pageSize = 10

  @IsIn(SORT_FIELDS)
  sortBy: (typeof SORT_FIELDS)[number] = 'createdAt'

  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc'
}
