import { Transform } from 'class-transformer'
import { IsByteLength, IsEmail, IsString, Matches, MinLength } from 'class-validator'

// MySQL counts Unicode variation selectors separately in VARCHAR(150).
export const ACCOUNT_TEXT = /^.{1,150}$/u

export function readText(value: unknown) {
  // The email and byte-length validators cannot encode unpaired UTF-16 surrogates.
  return typeof value === 'string' && !/\p{Surrogate}/u.test(value) ? value : undefined
}

export class CredentialsDto {
  @Transform(({ value }) => readText(value)?.trim())
  @IsEmail()
  @Matches(ACCOUNT_TEXT, { message: 'Email phải có từ 1 đến 150 ký tự.' })
  email!: string

  @Transform(({ value }) => readText(value))
  @IsString()
  @MinLength(6)
  @IsByteLength(0, 72)
  password!: string
}
