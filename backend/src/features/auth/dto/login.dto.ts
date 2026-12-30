import { Transform } from 'class-transformer'
import { IsByteLength, IsEmail, IsString, MaxLength, MinLength } from 'class-validator'

function readText(value: unknown) {
  // The email and byte-length validators cannot encode unpaired UTF-16 surrogates.
  return typeof value === 'string' && !/\p{Surrogate}/u.test(value) ? value : undefined
}

export function loginEmailKey(email: string) {
  return email.toLowerCase().normalize('NFC')
}

export class LoginDto {
  @Transform(({ value }) => readText(value)?.trim())
  @IsEmail()
  @MaxLength(150)
  email!: string

  @Transform(({ value }) => readText(value))
  @IsString()
  @MinLength(6)
  @IsByteLength(0, 72)
  password!: string
}
