import { IsString, MaxLength, ValidateIf } from 'class-validator'

export class RefreshTokenDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(4096)
  refreshToken?: string
}
