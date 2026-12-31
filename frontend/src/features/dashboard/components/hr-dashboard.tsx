import { Link } from '@tanstack/react-router'
import {
  Award,
  Download,
  FolderPlus,
  UserPlus,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { HR_DASHBOARD } from '../data/mock-dashboard'
import { OpenProgramsCard } from './open-programs-card'
import { ProfileBanner } from './profile-banner'

const LOAD_STATUS_CLASS = {
  'Ổn định': 'text-teal-700 dark:text-teal-400',
  'Gần đầy': 'text-amber-700 dark:text-amber-400',
  'Quá tải': 'text-destructive',
}

export function HrDashboard() {
  return (
    <div className='space-y-6'>
      {/* HR Quick Actions (US1, US11, US34) */}
      <div className='animate-stagger-in flex flex-wrap items-center justify-end gap-2'>
        <Button
          size='sm'
          className='gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
        >
          <UserPlus className='size-4' />
          Thêm hồ sơ TTS
        </Button>
        <Button asChild size='sm' variant='outline' className='gap-2'>
          <Link to='/hr/programs' search={{ create: true }}>
            <FolderPlus className='size-4' />
            Tạo chương trình
          </Link>
        </Button>
        <Button size='sm' variant='outline' className='gap-2'>
          <Download className='size-4' />
          Xuất báo cáo Excel/PDF
        </Button>
      </div>

      {/* Profile Summary Banner */}
      <ProfileBanner
        fullName='Lê Thảo Vy'
        initials='TV'
        roleLabel='Nhân sự (HR)'
        email='vy.le@edunera.vn'
        department='Phòng Nhân sự (HR)'
        meta='Quản lý 3 chương trình thực tập đang mở'
      />

      {/* Operational Cards: Attendance Today (US22), Contracts (US9, US10), Final Eval Summary (US20) */}
      <div className='grid gap-6 lg:grid-cols-3'>
        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 5 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='text-base'>Chuyên cần hôm nay</CardTitle>
          </CardHeader>
          <CardContent className='grid grid-cols-3 gap-2 text-center'>
            <div className='rounded-lg border bg-teal-50/40 p-3 dark:bg-teal-950/20'>
              <p className='text-lg font-bold text-teal-800 dark:text-teal-200'>
                {HR_DASHBOARD.attendanceToday.checkedIn}
              </p>
              <p className='text-[11px] text-muted-foreground'>Đã check-in</p>
            </div>
            <div className='rounded-lg border bg-amber-50/50 p-3 dark:bg-amber-950/20'>
              <p className='text-lg font-bold text-amber-800 dark:text-amber-200'>
                {HR_DASHBOARD.attendanceToday.late}
              </p>
              <p className='text-[11px] text-muted-foreground'>Đi muộn</p>
            </div>
            <div className='rounded-lg border bg-muted/40 p-3'>
              <p className='text-lg font-bold'>
                {HR_DASHBOARD.attendanceToday.onLeave}
              </p>
              <p className='text-[11px] text-muted-foreground'>Nghỉ phép</p>
            </div>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 6 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2 text-base'>
              Hợp đồng cần xử lý
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3 text-sm'>
            <div className='flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2'>
              <span className='text-xs text-muted-foreground'>
                Chưa upload hợp đồng
              </span>
              <span className='text-sm font-semibold tabular-nums text-destructive'>
                {HR_DASHBOARD.contracts.notUploaded}
              </span>
            </div>
            <div className='flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2'>
              <span className='text-xs text-muted-foreground'>
                Đang chờ TTS xác nhận
              </span>
              <span className='text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-400'>
                {HR_DASHBOARD.contracts.awaitingConfirm}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 7 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <Award className='size-4 text-brand-strong' />
              Tổng hợp đánh giá cuối kỳ
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            <div className='flex items-baseline justify-between'>
              <span className='text-2xl font-bold'>
                {HR_DASHBOARD.finalEvalProgress.pct}%
              </span>
              <span className='text-xs text-muted-foreground'>
                {HR_DASHBOARD.finalEvalProgress.scored} /{' '}
                {HR_DASHBOARD.finalEvalProgress.total} thực tập sinh
              </span>
            </div>
            <div className='h-2.5 w-full overflow-hidden rounded-full bg-muted'>
              <div
                className='h-full rounded-full bg-brand transition-all'
                style={{ width: `${HR_DASHBOARD.finalEvalProgress.pct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Latest Open Programs (API) + Mentor Workload Table (US31) */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <OpenProgramsCard />

        <Card
          className='animate-stagger-in shadow-none lg:col-span-6'
          style={{ '--stagger': 8 } as React.CSSProperties}
        >
          <CardHeader className='flex flex-row items-start justify-between gap-2'>
            <div>
              <CardTitle>Bảng tải công việc Mentor</CardTitle>
            </div>
            <Button variant='ghost' size='sm' className='text-brand-strong'>
              Phân công
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mentor</TableHead>
                  <TableHead>Số thực tập sinh</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {HR_DASHBOARD.mentorLoad.map(m => (
                  <TableRow key={m.name}>
                    <TableCell className='font-medium'>{m.name}</TableCell>
                    <TableCell>
                      {m.interns} / {m.max}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-sm font-medium ${LOAD_STATUS_CLASS[m.status]}`}
                      >
                        {m.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row: By School Bar + By Department Donut */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-7'
          style={{ '--stagger': 9 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Số lượng thực tập sinh theo trường</CardTitle>
            <CardDescription>
              Thống kê nguồn tuyển dụng sinh viên đang hoạt động
            </CardDescription>
          </CardHeader>
          <CardContent className='h-[260px]'>
            <ResponsiveContainer width='100%' height='100%'>
              <BarChart
                data={HR_DASHBOARD.bySchool}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray='3 3' className='stroke-border' />
                <XAxis dataKey='school' tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(0, 153, 255, 0.08)' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--popover)',
                    color: 'var(--popover-foreground)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey='count'
                  name='Thực tập sinh'
                  fill='var(--brand)'
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-5'
          style={{ '--stagger': 10 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Phân bổ theo phòng ban / vị trí</CardTitle>
            <CardDescription>Tổng cộng 64 thực tập sinh</CardDescription>
          </CardHeader>
          <CardContent className='flex h-[260px] flex-col items-center justify-center gap-3'>
            <div className='h-[180px] w-full'>
              <ResponsiveContainer width='100%' height='100%'>
                <PieChart>
                  <Pie
                    data={HR_DASHBOARD.byDepartment}
                    dataKey='value'
                    nameKey='name'
                    innerRadius={50}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {HR_DASHBOARD.byDepartment.map(entry => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      backgroundColor: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className='flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs'>
              {HR_DASHBOARD.byDepartment.map(item => (
                <div key={item.name} className='flex items-center gap-2'>
                  <span
                    className='size-2.5 rounded-full'
                    style={{ backgroundColor: item.color }}
                  />
                  <span className='text-muted-foreground'>
                    {item.name} ({item.value})
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
