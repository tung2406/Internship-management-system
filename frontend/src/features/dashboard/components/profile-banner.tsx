import { Link } from '@tanstack/react-router'
import { Building2, Calendar, Mail, UserRound } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  ROLE_LABELS,
  formatProfilePeriod,
  getProfileInitials,
  useMyProfile,
} from '@/features/profile/api'
import { useAuthStore, useDashboardRole } from '@/stores/auth-store'

export function ProfileBanner() {
  const role = useDashboardRole()
  const authEmail = useAuthStore(s => s.auth.user?.email)
  const { data: profile } = useMyProfile()
  const latestInternship = profile?.internships?.[0]
  const displayEmail = profile?.email || authEmail
  const displayName = profile?.fullName || displayEmail || 'Tài khoản'
  const displayDepartment =
    profile?.mentor?.department.name || latestInternship?.program.name
  const displayMeta = latestInternship
    ? formatProfilePeriod(
        latestInternship.program.startDate,
        latestInternship.program.endDate
      )
    : profile?.mentor?.title

  return (
    <Card
      className='animate-stagger-in shadow-none'
      style={{ '--stagger': 1 } as React.CSSProperties}
    >
      <CardContent className='flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
          <Avatar className='size-16 shrink-0 border-2 border-brand/25'>
            <AvatarFallback className='bg-brand/15 text-lg font-bold text-brand-strong'>
              {getProfileInitials(displayName)}
            </AvatarFallback>
          </Avatar>

          <div className='min-w-0 space-y-2'>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='text-lg font-bold tracking-tight text-foreground'>
                {displayName}
              </h2>
              <Badge
                variant='outline'
                className='border-brand/30 bg-brand/10 text-brand-strong dark:border-brand/40 dark:bg-brand/20'
              >
                {role ? ROLE_LABELS[role] : 'Chưa xác định vai trò'}
              </Badge>
            </div>

            <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
              <span className='flex items-center gap-1'>
                <Mail className='size-3.5 text-brand-strong' />
                {displayEmail}
              </span>
              {displayDepartment && (
                <span className='flex items-center gap-1'>
                  <Building2 className='size-3.5 text-brand-strong' />
                  {displayDepartment}
                </span>
              )}
              {displayMeta && (
                <span className='flex items-center gap-1'>
                  <Calendar className='size-3.5 text-brand-strong' />
                  {displayMeta}
                </span>
              )}
            </div>
          </div>
        </div>

        <Button
          asChild
          variant='outline'
          size='sm'
          className='w-fit shrink-0 gap-2'
        >
          <Link to='/profile'>
            <UserRound className='size-4' />
            Xem hồ sơ
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
