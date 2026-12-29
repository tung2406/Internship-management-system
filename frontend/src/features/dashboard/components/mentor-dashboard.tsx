import {
  AlertTriangle,
  Award,
  CalendarClock,
  ClipboardCheck,
  FileCheck2,
  Plus,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { MENTOR_DASHBOARD } from '../data/mock-dashboard'

const KPI_ICONS = [Users, FileCheck2, AlertTriangle, CalendarClock]

export function MentorDashboard() {
  return (
    <div className='space-y-6'>
      {/* Mentor Quick Actions (US15, US18) — strictly no attendance or CV per US40 */}
      <div className='animate-stagger-in flex flex-wrap items-center justify-end gap-2'>
        <Button
          size='sm'
          className='gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
        >
          <Plus className='size-4' />
          Giao nhiệm vụ
        </Button>
        <Button size='sm' variant='outline' className='gap-2'>
          <FileCheck2 className='size-4' />
          Duyệt báo cáo
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {MENTOR_DASHBOARD.kpis.map((kpi, idx) => {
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
                <Icon
                  className={`size-4 ${idx === 2 ? 'text-destructive' : 'text-brand-strong'}`}
                />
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

      {/* Final Evaluation Reminder Card (US19 -> HR US20) */}
      <Card
        className='animate-stagger-in border-brand/30 bg-brand/5 shadow-none'
        style={{ '--stagger': 5 } as React.CSSProperties}
      >
        <CardContent className='flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center'>
          <div className='flex items-start gap-3'>
            <div className='flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand/15 text-brand-strong'>
              <Award className='size-5' />
            </div>
            <div>
              <p className='text-sm font-semibold'>
                Nhắc đánh giá cuối kỳ: còn{' '}
                {MENTOR_DASHBOARD.finalEvalReminder.pendingCount} thực tập sinh
                chưa chấm kỹ năng / thái độ
              </p>
              <div className='mt-2 flex flex-wrap gap-2'>
                {MENTOR_DASHBOARD.finalEvalReminder.interns.map(name => (
                  <Badge key={name} variant='secondary' className='text-xs'>
                    {name}
                  </Badge>
                ))}
                <span className='self-center text-xs text-muted-foreground'>
                  • Hạn chót: {MENTOR_DASHBOARD.finalEvalReminder.deadline}
                </span>
              </div>
            </div>
          </div>
          <Button size='sm' variant='outline' className='shrink-0'>
            Chấm ngay
          </Button>
        </CardContent>
      </Card>

      {/* Middle Row: Pending Reviews + Progress Warnings */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-7'
          style={{ '--stagger': 6 } as React.CSSProperties}
        >
          <CardHeader className='flex flex-row items-start justify-between gap-2'>
            <div>
              <CardTitle className='flex items-center gap-2'>
                <ClipboardCheck className='size-5 text-brand-strong' />
                Hàng chờ duyệt
              </CardTitle>
              <CardDescription>
                Top 5 báo cáo tuần / task mới nộp cần chấm gấp
              </CardDescription>
            </div>
            <Button variant='ghost' size='sm' className='text-brand-strong'>
              Xem tất cả
            </Button>
          </CardHeader>
          <CardContent className='space-y-3'>
            {MENTOR_DASHBOARD.pendingReviews.map((review, idx) => (
              <div key={review.id}>
                {idx > 0 && <Separator className='mb-3' />}
                <div className='flex items-center justify-between gap-3'>
                  <div className='min-w-0'>
                    <p className='text-sm font-semibold'>{review.intern}</p>
                    <p className='truncate text-xs text-muted-foreground'>
                      {review.item} • {review.time}
                    </p>
                  </div>
                  <Button size='sm' variant='outline' className='shrink-0'>
                    Chấm bài
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-5'
          style={{ '--stagger': 7 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Cảnh báo tiến độ</CardTitle>
            <CardDescription>
              Sinh viên trễ báo cáo hoặc kẹt task cần nhắc kịp thời
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-3'>
            {MENTOR_DASHBOARD.warnings.map(item => (
              <Alert
                key={item.name}
                variant={item.level === 'danger' ? 'destructive' : 'default'}
                className={
                  item.level === 'warning'
                    ? 'border-amber-200 bg-amber-50/50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                    : undefined
                }
              >
                <AlertTriangle className='size-4' />
                <AlertTitle className='text-sm'>{item.name}</AlertTitle>
                <AlertDescription className='text-xs'>
                  {item.issue}
                </AlertDescription>
              </Alert>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row: Line + Horizontal Bar */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-6'
          style={{ '--stagger': 8 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Tỷ lệ nộp báo cáo đúng hạn (%)</CardTitle>
            <CardDescription>Biến động qua các tuần gần đây</CardDescription>
          </CardHeader>
          <CardContent className='h-[260px]'>
            <ResponsiveContainer width='100%' height='100%'>
              <LineChart
                data={MENTOR_DASHBOARD.onTimeRate}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray='3 3' className='stroke-border' />
                <XAxis dataKey='week' tick={{ fontSize: 12 }} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--popover)',
                    color: 'var(--popover-foreground)',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type='monotone'
                  dataKey='rate'
                  name='Tỷ lệ (%)'
                  stroke='var(--brand)'
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--brand)' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-6'
          style={{ '--stagger': 9 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>So sánh tiến độ thực tập sinh (%)</CardTitle>
            <CardDescription>Tỷ lệ hoàn thành lộ trình trong nhóm</CardDescription>
          </CardHeader>
          <CardContent className='h-[260px]'>
            <ResponsiveContainer width='100%' height='100%'>
              <BarChart
                data={MENTOR_DASHBOARD.internProgress}
                layout='vertical'
                margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray='3 3' className='stroke-border' />
                <XAxis type='number' domain={[0, 100]} tick={{ fontSize: 12 }} />
                <YAxis
                  dataKey='name'
                  type='category'
                  width={95}
                  tick={{ fontSize: 12 }}
                />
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
                  dataKey='progress'
                  name='Tiến độ (%)'
                  fill='var(--brand)'
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
