import { BadRequestException, ConflictException } from '@nestjs/common'
import { type InternshipProgram, InternshipProgramStatus as Status } from '../entities/internship-program.entity'
import { vietnamToday } from './program-dates.validator'

const transitions: Record<Status, readonly Status[]> = {
  [Status.Draft]: [Status.Receiving],
  [Status.Receiving]: [Status.Draft, Status.Started, Status.Cancelled],
  [Status.Started]: [Status.Ended],
  [Status.Ended]: [],
  [Status.Cancelled]: [],
}

const lockedAfterStart = ['departmentId', 'studentCapacity', 'startDate', 'endDate'] as const

export function validateProgramUpdate(current: InternshipProgram, next: InternshipProgram): void {
  const allowed = transitions[current.status]
  if (!allowed?.length) {
    throw new ConflictException('Không thể chỉnh sửa chương trình đã kết thúc hoặc đã hủy.')
  }
  if (next.status !== current.status && !allowed.includes(next.status)) {
    const message = 'Không thể chuyển sang trạng thái này từ trạng thái hiện tại.'
    throw new ConflictException({ message, errors: { status: message } })
  }
  if (current.status === Status.Started) {
    const locked = lockedAfterStart.filter(field => next[field] !== current[field])
    if (locked.length) {
      const message = 'Không thể sửa trường này khi chương trình đã bắt đầu.'
      throw new ConflictException({ message, errors: Object.fromEntries(locked.map(field => [field, message])) })
    }
  }
  if (next.startDate !== current.startDate && next.startDate < vietnamToday()) {
    const message = 'Ngày bắt đầu mới phải từ hôm nay theo giờ Việt Nam trở đi.'
    throw new BadRequestException({ message, errors: { startDate: message } })
  }
  if (next.endDate <= next.startDate) {
    const message = 'Ngày kết thúc phải sau ngày bắt đầu.'
    throw new BadRequestException({ message, errors: { endDate: message } })
  }
}
