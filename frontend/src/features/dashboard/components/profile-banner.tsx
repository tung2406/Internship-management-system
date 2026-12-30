import { Building2, Calendar, Mail, Pencil, UserCheck } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export type ProfileBannerProps = {
  fullName: string
  initials: string
  roleLabel: string
  email: string
  department: string
  meta: string
  status?: string
  onEditClick?: () => void
}

export function ProfileBanner({
  fullName,
  initials,
  roleLabel,
  email,
  department,
  meta,
  status = 'Đang hoạt động',
  onEditClick,
}: ProfileBannerProps) {
  return (
    <Card
      className='animate-stagger-in shadow-none'
      style={{ '--stagger': 1 } as React.CSSProperties}
    >
      <CardContent className='flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
          <Avatar className='size-16 shrink-0 border-2 border-brand/25'>
            <AvatarFallback className='bg-brand/15 text-lg font-bold text-brand-strong'>
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className='min-w-0 space-y-2'>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='text-lg font-bold tracking-tight text-foreground'>
                {fullName}
              </h2>
              <Badge
                variant='outline'
                className='border-brand/30 bg-brand/10 text-brand-strong dark:border-brand/40 dark:bg-brand/20'
              >
                {roleLabel}
              </Badge>
              <Badge
                variant='outline'
                className='border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200'
              >
                <UserCheck className='me-1 size-3' />
                {status}
              </Badge>
            </div>

            <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
              <span className='flex items-center gap-1'>
                <Mail className='size-3.5 text-brand-strong' />
                {email}
              </span>
              <span className='flex items-center gap-1'>
                <Building2 className='size-3.5 text-brand-strong' />
                {department}
              </span>
              <span className='flex items-center gap-1'>
                <Calendar className='size-3.5 text-brand-strong' />
                {meta}
              </span>
            </div>
          </div>
        </div>

        <Button
          variant='outline'
          size='sm'
          onClick={onEditClick}
          className='w-fit shrink-0 gap-2'
        >
          <Pencil className='size-4' />
          Chỉnh sửa hồ sơ
        </Button>
      </CardContent>
    </Card>
  )
}
