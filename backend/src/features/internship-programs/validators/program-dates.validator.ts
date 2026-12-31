import { ValidatorConstraint } from 'class-validator'
import type { ValidationArguments, ValidatorConstraintInterface } from 'class-validator'

const vietnamDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function vietnamToday(timestamp = Date.now()): string {
  const parts = vietnamDateFormatter.formatToParts(new Date(timestamp))
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)!.value
  return `${read('year')}-${read('month')}-${read('day')}`
}

export function isProgramDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

@ValidatorConstraint({ name: 'programDate', async: false })
export class ProgramDateValidator implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isProgramDate(value)
  }

  defaultMessage(args: ValidationArguments): string {
    const field = args.property === 'startDate' ? 'Ngày bắt đầu' : 'Ngày kết thúc'
    return `${field} phải là ngày hợp lệ theo định dạng YYYY-MM-DD.`
  }
}

@ValidatorConstraint({ name: 'programStartDate', async: false })
export class ProgramStartDateValidator implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return isProgramDate(value) && value >= vietnamToday()
  }

  defaultMessage(): string {
    return 'Ngày bắt đầu phải có dạng YYYY-MM-DD, hợp lệ và từ hôm nay theo giờ Việt Nam trở đi.'
  }
}

@ValidatorConstraint({ name: 'programEndDate', async: false })
export class ProgramEndDateValidator implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    const startDate = (args.object as { startDate?: unknown }).startDate
    return isProgramDate(value) && isProgramDate(startDate) && value > startDate
  }

  defaultMessage(): string {
    return 'Ngày kết thúc phải có dạng YYYY-MM-DD, hợp lệ và sau ngày bắt đầu.'
  }
}
