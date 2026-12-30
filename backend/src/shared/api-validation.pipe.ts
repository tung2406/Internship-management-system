import { ValidationPipe, type ValidationError } from '@nestjs/common'

export class ApiValidationPipe extends ValidationPipe {
  constructor() {
    super({ transform: true, whitelist: true, forbidNonWhitelisted: true })
  }

  protected override flattenValidationErrors(errors: ValidationError[]) {
    for (const { constraints } of errors) {
      if (constraints?.whitelistValidation) {
        constraints.whitelistValidation = 'Dữ liệu chứa trường không được phép.'
      }
    }
    return [...new Set(super.flattenValidationErrors(errors))]
  }
}
