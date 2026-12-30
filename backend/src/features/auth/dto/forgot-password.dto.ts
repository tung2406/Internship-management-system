import { Transform } from 'class-transformer'
import { IsEmail, Matches } from 'class-validator'
import { ACCOUNT_TEXT, readText } from './credentials.dto'

export class ForgotPasswordDto {
  @Transform(({ value }) => readText(value)?.trim())
  @IsEmail()
  @Matches(ACCOUNT_TEXT, { message: 'Email phải có từ 1 đến 150 ký tự.' })
  email!: string
}
