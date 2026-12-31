import {
  AlertCircle,
  Briefcase,
  GraduationCap,
  RefreshCw,
  UserCheck,
  UserRound,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import { useDashboardRole } from '@/stores/auth-store'
import {
  ROLE_LABELS,
  formatGenderLabel,
  formatProfileDate,
  formatProfilePeriod,
  formatStatusLabel,
  getProfileInitials,
  useMyProfile,
} from '../api'

function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return 'Chưa cập nhật'
  }
  return String(value)
}

function ReadOnlyField({
  id,
  label,
  value,
  className,
}: {
  id: string
  label: string
  value: string
  className?: string
}) {
  return (
    <div className='space-y-2'>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} readOnly disabled className={className} />
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <Card className='shadow-none'>
      <CardHeader>
        <div className='h-6 w-44 animate-pulse rounded bg-muted' />
        <div className='h-4 w-72 animate-pulse rounded bg-muted' />
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='flex items-center gap-4'>
          <div className='size-16 shrink-0 animate-pulse rounded-full bg-muted' />
          <div className='space-y-2'>
            <div className='h-5 w-40 animate-pulse rounded bg-muted' />
            <div className='h-4 w-56 animate-pulse rounded bg-muted' />
          </div>
        </div>
        <Separator />
        <div className='grid gap-4 sm:grid-cols-2'>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className='space-y-2'>
              <div className='h-4 w-24 animate-pulse rounded bg-muted' />
              <div className='h-10 w-full animate-pulse rounded-md bg-muted' />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function PersonalInfoSection() {
  const role = useDashboardRole()
  const { data: profile, isLoading, isError, error, refetch, isFetching } =
    useMyProfile()

  if (isLoading) {
    return <ProfileSkeleton />
  }

  if (isError || !profile) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Thông tin cá nhân</CardTitle>
          <CardDescription>
            Không thể tải dữ liệu hồ sơ từ hệ thống.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertTitle>Đã xảy ra lỗi</AlertTitle>
            <AlertDescription>
              {getServerErrorMessage(error)}
            </AlertDescription>
          </Alert>
          <Button
            type='button'
            variant='outline'
            onClick={() => void refetch()}
            loading={isFetching}
            loadingText='Đang thử lại...'
            className='gap-2'
          >
            <RefreshCw className='size-4' />
            Thử lại
          </Button>
        </CardContent>
      </Card>
    )
  }

  const isIntern = profile.role.includes('THUC_TAP_SINH')
  const isMentor = profile.role.includes('MENTOR')
  const roleLabel = role ? ROLE_LABELS[role] : profile.role.join(', ')
  const initials = getProfileInitials(profile.fullName)
  const latestInternship = profile.internships?.[0] ?? null

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
        <CardDescription>
          Thông tin hồ sơ được đồng bộ trực tiếp từ hệ thống.
        </CardDescription>
      </CardHeader>

      <CardContent className='space-y-6'>
        {/* Avatar & role summary */}
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
          <Avatar className='size-16 shrink-0 border-2 border-brand/25'>
            <AvatarFallback className='bg-brand/15 text-lg font-bold text-brand-strong'>
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className='min-w-0 space-y-1.5'>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='text-lg font-semibold text-foreground'>
                {profile.fullName}
              </h2>
              <Badge
                variant='outline'
                className='border-brand/30 bg-brand/10 text-brand-strong dark:border-brand/40 dark:bg-brand/20'
              >
                {roleLabel || 'Chưa xác định vai trò'}
              </Badge>
            </div>
            <p className='truncate text-sm text-muted-foreground'>
              {profile.email}
            </p>
          </div>
        </div>

        <Separator />

        {/* Section 1: Thông tin cơ bản & liên hệ */}
        <section className='space-y-4'>
          <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
            <UserRound className='size-4 text-brand-strong' />
            Thông tin liên hệ
          </h3>

          <div className='grid gap-4 sm:grid-cols-2'>
            <ReadOnlyField
              id='profile-full-name'
              label='Họ và tên'
              value={displayValue(profile.fullName)}
            />
            <ReadOnlyField
              id='profile-email'
              label='Email'
              value={displayValue(profile.email)}
            />
            <ReadOnlyField
              id='profile-phone'
              label='Số điện thoại'
              value={displayValue(profile.phoneNumber)}
              className='tabular-nums'
            />
            <ReadOnlyField
              id='profile-cccd'
              label='CCCD'
              value={displayValue(profile.identityNumber)}
              className='tabular-nums'
            />
            <ReadOnlyField
              id='profile-dob'
              label='Ngày sinh'
              value={formatProfileDate(profile.dateOfBirth)}
              className='tabular-nums'
            />
            <ReadOnlyField
              id='profile-gender'
              label='Giới tính'
              value={formatGenderLabel(profile.gender)}
            />
          </div>
        </section>

        {/* Intern-only sections: Đào tạo & Thực tập */}
        {isIntern && (
          <>
            <Separator />

            <section className='space-y-4'>
              <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                <GraduationCap className='size-4 text-brand-strong' />
                Thông tin đào tạo
              </h3>
              {profile.intern ? (
                <div className='grid gap-4 sm:grid-cols-2'>
                  <ReadOnlyField
                    id='profile-university'
                    label='Trường đại học'
                    value={displayValue(profile.intern.university.name)}
                  />
                  <ReadOnlyField
                    id='profile-major'
                    label='Ngành học'
                    value={displayValue(profile.intern.major.name)}
                  />
                  <ReadOnlyField
                    id='profile-student-id'
                    label='Mã sinh viên'
                    value={displayValue(profile.intern.studentCode)}
                    className='tabular-nums'
                  />
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>
                  Chưa có thông tin đào tạo thực tập sinh.
                </p>
              )}
            </section>

            <Separator />

            <section className='space-y-4'>
              <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                <Briefcase className='size-4 text-brand-strong' />
                Thông tin thực tập
              </h3>
              {latestInternship ? (
                <div className='grid gap-4 sm:grid-cols-2'>
                  <ReadOnlyField
                    id='profile-program'
                    label='Chương trình thực tập'
                    value={displayValue(latestInternship.program.name)}
                  />
                  <ReadOnlyField
                    id='profile-program-status'
                    label='Trạng thái hồ sơ'
                    value={formatStatusLabel(latestInternship.status)}
                  />
                  <ReadOnlyField
                    id='profile-mentor'
                    label='Mentor phụ trách'
                    value={displayValue(latestInternship.mentor?.fullName)}
                  />
                  <ReadOnlyField
                    id='profile-period'
                    label='Thời gian thực tập'
                    value={formatProfilePeriod(
                      latestInternship.program.startDate,
                      latestInternship.program.endDate
                    )}
                    className='tabular-nums'
                  />
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>
                  Bạn chưa đăng ký chương trình thực tập nào.
                </p>
              )}
            </section>
          </>
        )}

        {/* Mentor-only section */}
        {isMentor && (
          <>
            <Separator />

            <section className='space-y-4'>
              <h3 className='flex items-center gap-2 text-sm font-semibold text-foreground'>
                <UserCheck className='size-4 text-brand-strong' />
                Thông tin Mentor
              </h3>
              {profile.mentor ? (
                <div className='grid gap-4 sm:grid-cols-2'>
                  <ReadOnlyField
                    id='profile-employee-code'
                    label='Mã nhân viên'
                    value={displayValue(profile.mentor.employeeCode)}
                    className='tabular-nums'
                  />
                  <ReadOnlyField
                    id='profile-department'
                    label='Phòng ban'
                    value={displayValue(profile.mentor.department.name)}
                  />
                  <ReadOnlyField
                    id='profile-mentor-title'
                    label='Chức danh'
                    value={displayValue(profile.mentor.title)}
                  />
                  <ReadOnlyField
                    id='profile-mentor-specialty'
                    label='Chuyên môn'
                    value={displayValue(profile.mentor.specialty)}
                  />
                  <ReadOnlyField
                    id='profile-mentor-capacity'
                    label='Số thực tập sinh tối đa'
                    value={displayValue(profile.mentor.internCapacity)}
                    className='tabular-nums'
                  />
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>
                  Chưa có thông tin hồ sơ Mentor.
                </p>
              )}
            </section>
          </>
        )}
      </CardContent>
    </Card>
  )
}
