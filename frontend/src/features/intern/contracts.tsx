import { Link } from '@tanstack/react-router'
import { PageLayout } from '@/components/layout/page-layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  formatProfilePeriod,
  formatStatusLabel,
  useMyProfile,
} from '@/features/profile/api'

function InternshipList() {
  const { data, isPending, isError, refetch } = useMyProfile()
  if (isPending) return <p role='status'>Đang tải hồ sơ…</p>
  if (isError) {
    return (
      <div className='flex flex-wrap items-center gap-3'>
        <p role='alert'>Không thể tải hồ sơ thực tập.</p>
        <Button variant='outline' size='sm' onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    )
  }
  if (!data.internships?.length) {
    return <p>Bạn chưa đăng ký chương trình thực tập nào.</p>
  }
  return (
    <ul className='divide-y'>
      {data.internships.map(({ id, program, status }) => (
        <li
          key={id}
          className='flex flex-wrap items-center justify-between gap-2 py-3'
        >
          <div>
            <p className='font-medium'>{program.name}</p>
            <p className='text-muted-foreground'>
              {formatProfilePeriod(program.startDate, program.endDate)}
            </p>
          </div>
          <Badge variant='secondary'>{formatStatusLabel(status)}</Badge>
        </li>
      ))}
    </ul>
  )
}

export function ContractsPage() {
  return (
    <PageLayout
      title='Hồ sơ & Hợp đồng'
      description='Theo dõi hồ sơ của bạn trong từng chương trình thực tập.'
    >
      <Card className='shadow-none'>
        <CardHeader className='flex flex-wrap items-center justify-between gap-3'>
          <CardTitle>Hồ sơ thực tập</CardTitle>
          <Button asChild variant='outline' size='sm'>
            <Link to='/profile'>Xem hồ sơ cá nhân</Link>
          </Button>
        </CardHeader>
        <CardContent className='text-sm'>
          <InternshipList />
        </CardContent>
      </Card>
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Hợp đồng thực tập</CardTitle>
        </CardHeader>
        <CardContent className='text-sm text-muted-foreground'>
          Chức năng xem và xác nhận hợp đồng đang được phát triển.
        </CardContent>
      </Card>
    </PageLayout>
  )
}
