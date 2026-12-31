import { CalendarDays, Clock } from 'lucide-react'
import { INTERN_DASHBOARD } from '@/features/dashboard/data/mock-dashboard'
import { InternPreview } from './preview'

export function SchedulePage() {
  return (
    <InternPreview
      title='Lịch thực tập'
      heading='Sự kiện sắp tới'
      icon={CalendarDays}
    >
      <ol className='divide-y'>
        {INTERN_DASHBOARD.upcomingEvents.map(event => (
          <li
            key={event.id}
            className='flex flex-wrap items-center justify-between gap-2 py-4'
          >
            <span className='font-medium'>{event.title}</span>
            <span className='flex items-center gap-2 text-muted-foreground'>
              <Clock className='size-4' />
              {event.time}
            </span>
          </li>
        ))}
      </ol>
    </InternPreview>
  )
}
