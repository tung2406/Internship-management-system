import { Wallet } from 'lucide-react'
import { INTERN_DASHBOARD } from '@/features/dashboard/data/mock-dashboard'
import { InternPreview } from './preview'

export function BenefitsPage() {
  const { latestPeriod, latestAllowance, totalReceived, pendingTickets } =
    INTERN_DASHBOARD.benefits
  return (
    <InternPreview
      title='Quyền lợi & Hỗ trợ'
      heading='Phụ cấp thực tập'
      icon={Wallet}
    >
      <dl className='divide-y'>
        <div className='flex flex-wrap justify-between gap-2 py-4'>
          <dt>{latestPeriod}</dt>
          <dd className='font-semibold'>{latestAllowance}</dd>
        </div>
        <div className='flex flex-wrap justify-between gap-2 py-4'>
          <dt>Tổng đã nhận</dt>
          <dd className='font-semibold'>{totalReceived}</dd>
        </div>
        <div className='flex flex-wrap justify-between gap-2 py-4'>
          <dt>Yêu cầu hỗ trợ chờ HR phản hồi</dt>
          <dd className='font-semibold'>{pendingTickets} yêu cầu</dd>
        </div>
      </dl>
    </InternPreview>
  )
}
