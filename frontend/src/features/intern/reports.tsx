import { FileText } from 'lucide-react'
import { INTERN_DASHBOARD } from '@/features/dashboard/data/mock-dashboard'
import { InternPreview } from './preview'

export function ReportsPage() {
  const { currentWeek, weeklyTasks, reportDeadline } = INTERN_DASHBOARD
  return (
    <InternPreview
      title='Báo cáo tuần'
      heading={`Tiến độ đến tuần ${currentWeek}`}
      icon={FileText}
    >
      <div className='my-4 flex flex-wrap justify-between gap-2 rounded-lg bg-muted/60 p-4'>
        <span>Hạn nộp báo cáo tiếp theo</span>
        <strong>{reportDeadline}</strong>
      </div>
      <ul className='divide-y'>
        {weeklyTasks.map(({ week, done }) => (
          <li key={week} className='flex flex-wrap justify-between gap-2 py-3'>
            <span className='font-medium'>{week}</span>
            <span>{done} nhiệm vụ hoàn thành</span>
          </li>
        ))}
      </ul>
      <p className='mt-3 text-muted-foreground'>
        Chức năng nộp báo cáo đang được phát triển.
      </p>
    </InternPreview>
  )
}
