import { CheckSquare } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { INTERN_DASHBOARD } from '@/features/dashboard/data/mock-dashboard'
import { InternPreview } from './preview'

export function TasksPage() {
  return (
    <InternPreview
      title='Nhiệm vụ'
      heading='Nhiệm vụ cần theo dõi'
      icon={CheckSquare}
    >
      <ul className='divide-y'>
        {INTERN_DASHBOARD.tasks.map(task => (
          <li
            key={task.id}
            className='flex items-center justify-between gap-3 py-4'
          >
            <div className='space-y-1'>
              <p className='font-medium'>{task.title}</p>
              <p
                className={
                  task.overdue ? 'text-destructive' : 'text-muted-foreground'
                }
              >
                {task.due}
              </p>
            </div>
            <Badge variant={task.overdue ? 'destructive' : 'secondary'}>
              {task.status}
            </Badge>
          </li>
        ))}
      </ul>
    </InternPreview>
  )
}
