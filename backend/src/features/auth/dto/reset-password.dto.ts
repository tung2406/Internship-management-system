import { Transform } from 'class-transformer'
import { IsByteLength, IsString, Matches, MinLength } from 'class-validator'
import { readText } from './credentials.dto'

export class ResetPasswordDto {
  @Matches(/^[a-f0-9]{64}$/, { message: 'Liên kết đặt lại mật khẩu không hợp lệ.' })
  token!: string

  @Transform(({ value }) => readText(value))
  @IsString()
  @MinLength(6)
  @IsByteLength(0, 72)
  newPassword!: string
}
