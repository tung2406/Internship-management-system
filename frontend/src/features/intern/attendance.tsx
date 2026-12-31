import { Fingerprint } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { INTERN_DASHBOARD } from '@/features/dashboard/data/mock-dashboard'
import { formatProfileDate } from '@/features/profile/api'
import { InternPreview } from './preview'

const statusLabels = { ok: 'Đạt', failed: 'Chưa đạt', pending: 'Chờ chấm công' }

export function AttendancePage() {
  const records = Object.entries(INTERN_DASHBOARD.attendance.records).sort(
    ([a], [b]) => b.localeCompare(a)
  )
  return (
    <InternPreview
      title='Chấm công & Nghỉ phép'
      heading='Lịch sử chấm công'
      icon={Fingerprint}
    >
      <ul className='divide-y'>
        {records.map(([date, { checkInTime, checkOutTime, status }]) => (
          <li
            key={date}
            className='flex flex-wrap items-center justify-between gap-2 py-3'
          >
            <div className='flex flex-col gap-1 tabular-nums sm:flex-row sm:gap-10'>
              <time dateTime={date} className='font-medium'>
                {formatProfileDate(date)}
              </time>
              <span className='text-muted-foreground'>
                {checkInTime ?? '--:--'} – {checkOutTime ?? '--:--'}
              </span>
            </div>
            <Badge variant={status === 'failed' ? 'destructive' : 'secondary'}>
              {checkInTime && !checkOutTime
                ? 'Chưa chấm giờ ra'
                : statusLabels[status]}
            </Badge>
          </li>
        ))}
      </ul>
      <p className='mt-3 text-muted-foreground'>
        Chức năng chấm công và gửi đơn nghỉ phép đang được phát triển.
      </p>
    </InternPreview>
  )
}
