import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  PROGRAM_STATUS_BADGE_CLASS,
  PROGRAM_STATUS_LABELS,
  internshipProgramsQueryKey,
  listInternshipPrograms,
} from '@/features/hr-programs/api'
import { getServerErrorMessage } from '@/lib/handle-server-error'

export function OpenProgramsCard() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: [...internshipProgramsQueryKey, 'hr-dashboard-latest-open'],
    queryFn: () =>
      listInternshipPrograms({
        statuses: ['TIEP_NHAN', 'BAT_DAU'],
        page: 1,
        pageSize: 3,
      }),
    staleTime: 60_000,
  })

  const items = data?.items ?? []

  return (
    <Card
      className='animate-stagger-in shadow-none lg:col-span-6'
      style={{ '--stagger': 7 } as React.CSSProperties}
    >
      <CardHeader className='flex flex-row items-start justify-between gap-2'>
        <div>
          <CardTitle className='flex items-center gap-2'>
            Chương trình đang mở
          </CardTitle>
        </div>
        <Button asChild variant='ghost' size='sm' className='text-brand-strong'>
          <Link to='/hr/programs'>Xem tất cả</Link>
        </Button>
      </CardHeader>

      <CardContent className='space-y-3'>
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className='space-y-2 rounded-lg border p-3'>
              <div className='flex items-center justify-between gap-2'>
                <Skeleton className='h-4 w-40' />
                <Skeleton className='h-5 w-20' />
              </div>
              <Skeleton className='h-3 w-28' />
              <Skeleton className='h-2 w-full rounded-full' />
            </div>
          ))
        ) : isError ? (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
              <span>{getServerErrorMessage(error)}</span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => void refetch()}
                loading={isFetching}
                className='gap-1.5'
              >
                <RefreshCw className='size-3.5' />
                Thử lại
              </Button>
            </AlertDescription>
          </Alert>
        ) : items.length === 0 ? (
          <div className='flex h-40 flex-col items-center justify-center rounded-lg border border-dashed text-center text-sm text-muted-foreground'>
            Hiện chưa có chương trình thực tập nào đang mở.
          </div>
        ) : (
          items.map(program => {
            const pct = Math.min(
              100,
              Math.round(
                (program.enrolledCount / Math.max(1, program.studentCapacity)) *
                  100
              )
            )
            return (
              <div
                key={program.id}
                className='space-y-2 rounded-lg border p-3 transition-colors hover:bg-muted/40'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <span className='text-xs font-semibold text-brand-strong tabular-nums'>
                        {program.code}
                      </span>
                      {program.pendingCount > 0 && (
                        <span className='text-xs font-medium text-amber-700 dark:text-amber-400'>
                          {program.pendingCount} chờ duyệt
                        </span>
                      )}
                    </div>
                    <p className='truncate text-sm font-medium text-foreground'>
                      {program.name}
                    </p>
                    <p className='truncate text-xs text-muted-foreground'>
                      {program.departmentName}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-medium ${PROGRAM_STATUS_BADGE_CLASS[program.status]}`}
                  >
                    {PROGRAM_STATUS_LABELS[program.status]}
                  </span>
                </div>

                <div className='space-y-1'>
                  <div className='flex items-center justify-between text-xs tabular-nums'>
                    <span className='text-muted-foreground'>
                      Đã duyệt: {program.enrolledCount}/
                      {program.studentCapacity}
                    </span>
                    <span className='font-medium text-foreground'>{pct}%</span>
                  </div>
                  <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                    <div
                      className='h-full rounded-full bg-brand-strong'
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
