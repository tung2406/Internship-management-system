import {
  Award,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSignature,
  FileText,
  FolderPlus,
  UserPlus,
  Users,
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
import { Badge } from '@/components/ui/badge'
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

const KPI_ICONS = [FileText, Users, ClipboardList, CheckCircle2]

const LOAD_STATUS_CLASS = {
  'Ổn định':
    'bg-teal-100/30 text-teal-900 border-teal-200 dark:text-teal-200 dark:border-teal-800',
  'Gần đầy':
    'bg-amber-100/50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800',
  'Quá tải':
    'bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/50 dark:text-primary',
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
        <Button size='sm' variant='outline' className='gap-2'>
          <FolderPlus className='size-4' />
          Tạo chương trình
        </Button>
        <Button size='sm' variant='outline' className='gap-2'>
          <Download className='size-4' />
          Xuất báo cáo Excel/PDF
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {HR_DASHBOARD.kpis.map((kpi, idx) => {
          const Icon = KPI_ICONS[idx]
          return (
            <Card
              key={kpi.label}
              className='animate-stagger-in shadow-none'
              style={{ '--stagger': idx + 1 } as React.CSSProperties}
            >
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                <CardTitle className='text-sm font-medium text-muted-foreground'>
                  {kpi.label}
                </CardTitle>
                <Icon className='size-4 text-brand-strong' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-bold tracking-tight'>
                  {kpi.value}
                </div>
                <p className='mt-1 text-xs text-muted-foreground'>{kpi.sub}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Operational Cards: Attendance Today (US22), Contracts (US9, US10), Final Eval Summary (US20) */}
      <div className='grid gap-6 lg:grid-cols-3'>
        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 5 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='text-base'>Chuyên cần hôm nay</CardTitle>
            <CardDescription className='text-xs'>
              Tổng số {HR_DASHBOARD.attendanceToday.total} thực tập sinh
            </CardDescription>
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
              <FileSignature className='size-4 text-brand-strong' />
              Hợp đồng cần xử lý
            </CardTitle>
            <CardDescription className='text-xs'>
              Theo dõi ký kết &amp; lưu trữ hồ sơ
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-3 text-sm'>
            <div className='flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2'>
              <span className='text-xs text-muted-foreground'>
                Chưa upload hợp đồng
              </span>
              <Badge variant='destructive'>
                {HR_DASHBOARD.contracts.notUploaded}
              </Badge>
            </div>
            <div className='flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2'>
              <span className='text-xs text-muted-foreground'>
                Đang chờ TTS xác nhận
              </span>
              <Badge
                variant='outline'
                className='border-amber-300 bg-amber-100/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
              >
                {HR_DASHBOARD.contracts.awaitingConfirm}
              </Badge>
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
            <CardDescription className='text-xs'>
              Tiến độ Mentor chấm điểm thực tập sinh
            </CardDescription>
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

      {/* Mentor Workload Table (moved from Admin — US31) */}
      <Card
        className='animate-stagger-in shadow-none'
        style={{ '--stagger': 8 } as React.CSSProperties}
      >
        <CardHeader className='flex flex-row items-start justify-between gap-2'>
          <div>
            <CardTitle>Bảng tải công việc Mentor</CardTitle>
            <CardDescription>
              Số TTS mỗi Mentor đang quản lý để cân bằng khi phân công
            </CardDescription>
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
                    <Badge
                      variant='outline'
                      className={LOAD_STATUS_CLASS[m.status]}
                    >
                      {m.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
