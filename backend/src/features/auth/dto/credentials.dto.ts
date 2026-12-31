import { applyDecorators } from '@nestjs/common'
import { Transform } from 'class-transformer'
import { ValidateBy } from 'class-validator'
import { authFields } from '../../../shared/auth-validation'

// Keep Nest's whitelist and validation of missing fields while sharing form rules.
export function AuthField(name: keyof typeof authFields) {
  const schema = authFields[name]
  return applyDecorators(
    Transform(({ value }) => {
      const parsed = schema.safeParse(value)
      return parsed.success ? parsed.data : value
    }),
    ValidateBy({
      name: 'authField',
      validator: {
        validate: value => schema.safeParse(value).success,
        defaultMessage: args =>
          schema.safeParse(args?.value).error?.issues[0].message ?? 'Dữ liệu không hợp lệ.',
      },
    }),
  )
}

export class EmailDto {
  @AuthField('email')
  email!: string
}

export class CredentialsDto extends EmailDto {
  @AuthField('loginPassword')
  password!: string
}
