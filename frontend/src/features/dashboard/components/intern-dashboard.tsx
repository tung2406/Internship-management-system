import { useEffect, useMemo, useState } from 'react'
import { addDays, format, isAfter, startOfDay, startOfWeek } from 'date-fns'
import { vi } from 'date-fns/locale'
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ClipboardList,
  Clock,
  Fingerprint,
  HelpCircle,
  MessageSquareText,
  TrendingUp,
  Wallet,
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar as DateCalendar } from '@/components/ui/calendar'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { INTERN_DASHBOARD } from '../data/mock-dashboard'

const KPI_ICONS = [TrendingUp, ClipboardList, Clock, CheckCircle2]

const TASK_STATUS_CLASS = {
  'Chờ làm':
    'bg-neutral-300/40 text-foreground border-neutral-300 dark:bg-neutral-800 dark:border-neutral-700',
  'Đang làm':
    'bg-sky-200/40 text-sky-900 border-sky-300 dark:text-sky-100 dark:border-sky-800',
  'Cần sửa':
    'bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/50 dark:text-primary',
}

type DayAttendanceStatus = 'ok' | 'failed' | 'pending'

const WEEK_DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

const DAY_STATUS_CLASS: Record<DayAttendanceStatus, string> = {
  ok: 'border-brand bg-brand/15 text-brand-strong dark:bg-brand/20',
  failed:
    'border-destructive/40 bg-destructive/15 text-destructive dark:bg-destructive/25 dark:text-red-300',
  pending:
    'border-border bg-muted/60 text-muted-foreground dark:bg-muted/40',
}

const DAY_STATUS_LABEL: Record<DayAttendanceStatus, string> = {
  ok: 'Đạt',
  failed: 'Chưa đạt',
  pending: 'Chưa đến',
}

function parseHHMM(time: string | null): number | null {
  if (!time) return null
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h * 60 + m
}

function formatDuration(totalSeconds: number, showSeconds = false): string {
  const safe = Math.max(0, totalSeconds)
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  if (showSeconds) {
    return `${String(h).padStart(2, '0')}g ${String(m).padStart(2, '0')}p ${String(s).padStart(2, '0')}s`
  }
  return `${String(h).padStart(2, '0')}g ${String(m).padStart(2, '0')}p`
}

function getDefaultDate(): Date {
  const [y, m, d] = INTERN_DASHBOARD.attendance.defaultDate
    .split('-')
    .map(Number)
  return new Date(y, m - 1, d)
}

export function InternDashboard() {
  const today = useMemo(() => startOfDay(getDefaultDate()), [])
  const [selectedDate, setSelectedDate] = useState<Date>(() => getDefaultDate())
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    // shortcut: dùng giờ client; khi nối API chấm công, tính offset = serverTime - Date.now() để đồng bộ giờ server
    const timer = window.setInterval(() => setNow(new Date()), 1_000)
    return () => window.clearInterval(timer)
  }, [])

  const selectedKey = format(selectedDate, 'yyyy-MM-dd')
  const selectedRecord = INTERN_DASHBOARD.attendance.records[selectedKey]
  const isFutureDay = isAfter(startOfDay(selectedDate), today)
  const checkIn = selectedRecord?.checkInTime ?? null
  const checkOut = selectedRecord?.checkOutTime ?? null

  const dayStatus: DayAttendanceStatus = selectedRecord
    ? selectedRecord.status
    : isFutureDay
      ? 'pending'
      : 'pending'

  const workedLabel = useMemo(() => {
    const inMin = parseHHMM(checkIn)
    if (inMin === null) return '--:--'
    const outMin = parseHHMM(checkOut)
    // Khi đã check-out thì khóa cố định theo (giờ ra - giờ vào)
    if (outMin !== null) {
      return formatDuration((outMin - inMin) * 60, false)
    }
    // Khi chưa check-out thì tính trực tiếp theo (giờ hiện tại - giờ vào)
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
    const inSec = inMin * 60
    if (nowSec < inSec) return '00g 00p 00s'
    return formatDuration(nowSec - inSec, true)
  }, [checkIn, checkOut, now])

  const weekDays = useMemo(() => {
    const monday = startOfWeek(selectedDate, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i)
      const key = format(date, 'yyyy-MM-dd')
      const record = INTERN_DASHBOARD.attendance.records[key]
      const future = isAfter(startOfDay(date), today)
      const status: DayAttendanceStatus = record
        ? record.status
        : future
          ? 'pending'
          : 'pending'
      return {
        key,
        date,
        label: WEEK_DAY_LABELS[i],
        dayNum: format(date, 'dd'),
        status,
        isSelected: key === selectedKey,
      }
    })
  }, [selectedDate, selectedKey, today])

  const statusBadge =
    checkIn && !checkOut
      ? {
          text: 'Đang làm việc',
          className:
            'border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200',
        }
      : dayStatus === 'ok'
        ? {
            text: 'Đạt',
            className:
              'border-brand/40 bg-brand/10 text-brand-strong dark:border-brand/50',
          }
        : dayStatus === 'failed'
          ? {
              text: 'Chưa đạt',
              className:
                'border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/30 dark:text-red-300',
            }
          : {
              text: isFutureDay ? 'Chưa đến' : 'Chưa chấm công',
              className:
                'border-neutral-300 bg-neutral-300/40 text-muted-foreground dark:border-neutral-700 dark:bg-neutral-800',
            }

  return (
    <div className='space-y-6'>
      {/* Onboarding Checklist Banner (shown only when incomplete — US4, US10) */}
      {!INTERN_DASHBOARD.onboarding.completed && (
        <Alert className='animate-stagger-in border-amber-200 bg-amber-50/60 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'>
          <ClipboardList className='size-4' />
          <AlertTitle className='text-sm font-semibold'>
            Hoàn tất thủ tục onboarding để kích hoạt đầy đủ quyền lợi
          </AlertTitle>
          <AlertDescription className='mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
            <ul className='flex flex-wrap gap-x-5 gap-y-1 text-xs'>
              {INTERN_DASHBOARD.onboarding.items.map(item => (
                <li
                  key={item.id}
                  className={item.done ? 'line-through opacity-70' : 'font-medium'}
                >
                  {item.done ? '✓ ' : '• '}
                  {item.label}
                </li>
              ))}
            </ul>
            <Button size='sm' variant='outline' className='w-fit shrink-0'>
              Hoàn tất ngay
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* 4 KPI Cards */}
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {INTERN_DASHBOARD.kpis.map((kpi, idx) => {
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

      {/* Quick Attendance (US21, US24) + Benefits (US26, US27) + Upcoming Events (US14, US35, US36) */}
      <div className='grid gap-6 lg:grid-cols-3'>
        {/* Check-in Widget (US21, US24) */}
        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 5 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <div className='flex items-center justify-between gap-2'>
              <CardTitle className='flex items-center gap-2 text-base'>
                <Fingerprint className='size-4 text-brand-strong' />
                Check-in
              </CardTitle>
              <Badge variant='outline' className={statusBadge.className}>
                {statusBadge.text}
              </Badge>
            </div>
            <div className='flex items-center gap-2 pt-1'>
              <div
                className='flex h-8 shrink-0 items-center gap-2 rounded-md border bg-muted/40 px-3 text-xs font-semibold tabular-nums text-foreground'
                title='Giờ hiện tại (tạm dùng giờ thiết bị; sẽ đồng bộ giờ server khi nối API)'
              >
                <Clock className='size-3.5 text-brand-strong' />
                <span>{format(now, 'HH:mm:ss')}</span>
              </div>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant='outline'
                    size='sm'
                    className='h-8 min-w-0 flex-1 justify-start gap-2 text-xs font-normal'
                  >
                    <CalendarIcon className='size-3.5 shrink-0 text-muted-foreground' />
                    <span className='truncate capitalize'>
                      {format(selectedDate, 'EEEE, dd/MM/yyyy', { locale: vi })}
                    </span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className='w-auto p-0' align='start'>
                  <DateCalendar
                    mode='single'
                    selected={selectedDate}
                    onSelect={date => {
                      if (date) {
                        setSelectedDate(date)
                        setCalendarOpen(false)
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </CardHeader>
          <CardContent className='space-y-3'>
            <div className='grid grid-cols-3 gap-2 rounded-lg border bg-muted/30 p-3 text-xs'>
              <div>
                <p className='text-muted-foreground'>Giờ vào</p>
                <p className='mt-1 text-sm font-semibold tabular-nums'>
                  {checkIn ?? '--:--'}
                </p>
              </div>
              <div>
                <p className='text-muted-foreground'>Giờ ra</p>
                <p className='mt-1 text-sm font-semibold tabular-nums'>
                  {checkOut ?? '--:--'}
                </p>
              </div>
              <div>
                <p className='text-muted-foreground'>Đã làm</p>
                <p className='mt-1 text-sm font-semibold tabular-nums text-brand-strong'>
                  {workedLabel}
                </p>
              </div>
            </div>

            <div className='grid grid-cols-7 gap-1'>
              {weekDays.map(day => (
                <button
                  key={day.key}
                  type='button'
                  onClick={() => setSelectedDate(day.date)}
                  title={`${day.label} ${format(day.date, 'dd/MM/yyyy')} — ${DAY_STATUS_LABEL[day.status]}`}
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center rounded-md border py-2 text-[11px] leading-tight transition-colors',
                    DAY_STATUS_CLASS[day.status],
                    day.isSelected &&
                      'ring-2 ring-brand-strong/50 ring-offset-1 ring-offset-card'
                  )}
                >
                  <span className='font-medium'>{day.label}</span>
                  <span className='mt-1 font-semibold tabular-nums'>
                    {day.dayNum}
                  </span>
                </button>
              ))}
            </div>

            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-3 text-xs text-muted-foreground'>
                <span className='flex items-center gap-1'>
                  <span className='inline-block size-2 rounded-full bg-brand' />
                  Đạt
                </span>
                <span className='flex items-center gap-1'>
                  <span className='inline-block size-2 rounded-full bg-destructive' />
                  Chưa đạt
                </span>
                <span className='flex items-center gap-1'>
                  <span className='inline-block size-2 rounded-full bg-muted-foreground/40' />
                  Chưa đến
                </span>
              </div>
              <Button variant='destructive' size='sm' className='shrink-0'>
                Nộp đơn xin nghỉ
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Benefits & Support Card */}
        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 6 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <Wallet className='size-4 text-brand-strong' />
              Quyền lợi &amp; Hỗ trợ
            </CardTitle>
            <CardDescription className='text-xs'>
              Phụ cấp thực tập và yêu cầu HR
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-3 text-sm'>
            <div className='flex items-center justify-between'>
              <span className='text-muted-foreground'>
                {INTERN_DASHBOARD.benefits.latestPeriod}
              </span>
              <span className='font-bold'>
                {INTERN_DASHBOARD.benefits.latestAllowance}
              </span>
            </div>
            <div className='flex items-center justify-between text-xs'>
              <span className='text-muted-foreground'>Tổng đã nhận</span>
              <span className='font-medium'>
                {INTERN_DASHBOARD.benefits.totalReceived}
              </span>
            </div>
            <Separator />
            <div className='flex items-center justify-between text-xs'>
              <span className='flex items-center gap-2 text-muted-foreground'>
                <HelpCircle className='size-3.5 text-brand-strong' />
                Yêu cầu hỗ trợ chờ HR
              </span>
              <Badge variant='secondary'>
                {INTERN_DASHBOARD.benefits.pendingTickets} yêu cầu
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Events (US14, US35, US36) */}
        <Card
          className='animate-stagger-in shadow-none'
          style={{ '--stagger': 7 } as React.CSSProperties}
        >
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <CalendarIcon className='size-4 text-brand-strong' />
              Lịch thực tập &amp; họp sắp tới
            </CardTitle>
            <CardDescription className='text-xs'>
              3 sự kiện gần nhất
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-3'>
            {INTERN_DASHBOARD.upcomingEvents.map(ev => (
              <div
                key={ev.id}
                className='rounded-md border bg-muted/30 px-3 py-2 text-xs'
              >
                <p className='font-medium text-foreground'>{ev.title}</p>
                <p className='mt-1 text-muted-foreground'>{ev.time}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Middle Row: Tasks (US16) + Progress & Feedback (US17, US18) */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-7'
          style={{ '--stagger': 8 } as React.CSSProperties}
        >
          <CardHeader className='flex flex-row items-start justify-between gap-2'>
            <div>
              <CardTitle>Nhiệm vụ sắp đến hạn</CardTitle>
              <CardDescription>
                Top 4 task cần theo dõi và cập nhật tiến độ
              </CardDescription>
            </div>
            <Button variant='ghost' size='sm' className='text-brand-strong'>
              Xem tất cả
            </Button>
          </CardHeader>
          <CardContent className='space-y-3'>
            {INTERN_DASHBOARD.tasks.map((task, idx) => (
              <div key={task.id}>
                {idx > 0 && <Separator className='mb-3' />}
                <button
                  type='button'
                  className='flex w-full items-center justify-between gap-3 rounded-lg p-2 text-start transition-colors hover:bg-muted/60'
                >
                  <div className='min-w-0 space-y-1'>
                    <p className='truncate text-sm font-medium'>{task.title}</p>
                    <p
                      className={`flex items-center gap-1 text-xs ${
                        task.overdue
                          ? 'font-medium text-destructive'
                          : 'text-muted-foreground'
                      }`}
                    >
                      <Clock className='size-3.5' />
                      {task.due}
                    </p>
                  </div>
                  <Badge
                    variant='outline'
                    className={`shrink-0 ${TASK_STATUS_CLASS[task.status]}`}
                  >
                    {task.status}
                  </Badge>
                </button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-5'
          style={{ '--stagger': 9 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Tiến độ &amp; phản hồi từ Mentor</CardTitle>
            <CardDescription>
              Tuần {INTERN_DASHBOARD.currentWeek} /{' '}
              {INTERN_DASHBOARD.totalWeeks} ({INTERN_DASHBOARD.progressPct}%)
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='h-2.5 w-full overflow-hidden rounded-full bg-muted'>
              <div
                className='h-full rounded-full bg-brand transition-all'
                style={{ width: `${INTERN_DASHBOARD.progressPct}%` }}
              />
            </div>
            {INTERN_DASHBOARD.feedbacks.map((fb, idx) => (
              <div
                key={fb.id}
                className='rounded-lg border bg-muted/30 p-3 text-sm'
              >
                <div className='mb-1 flex items-center justify-between gap-2'>
                  <span className='flex items-center gap-2 font-semibold'>
                    {idx === 0 ? (
                      <MessageSquareText className='size-4 text-brand-strong' />
                    ) : (
                      <CalendarIcon className='size-4 text-brand-strong' />
                    )}
                    {fb.from}
                  </span>
                  <span className='shrink-0 text-xs text-muted-foreground'>
                    {fb.time}
                  </span>
                </div>
                <p className='text-xs leading-relaxed text-muted-foreground'>
                  {fb.content}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-7'
          style={{ '--stagger': 10 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Số task hoàn thành qua từng tuần</CardTitle>
            <CardDescription>Theo dõi nhịp độ làm việc 4 tuần đầu</CardDescription>
          </CardHeader>
          <CardContent className='h-[260px]'>
            <ResponsiveContainer width='100%' height='100%'>
              <BarChart
                data={INTERN_DASHBOARD.weeklyTasks}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray='3 3' className='stroke-border' />
                <XAxis dataKey='week' tick={{ fontSize: 12 }} />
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
                  dataKey='done'
                  name='Task hoàn thành'
                  fill='var(--brand)'
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-5'
          style={{ '--stagger': 11 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle>Tỷ lệ trạng thái task</CardTitle>
            <CardDescription>Phân bổ tổng số nhiệm vụ hiện tại</CardDescription>
          </CardHeader>
          <CardContent className='flex h-[260px] flex-col items-center justify-center gap-3'>
            <div className='h-[180px] w-full'>
              <ResponsiveContainer width='100%' height='100%'>
                <PieChart>
                  <Pie
                    data={INTERN_DASHBOARD.taskStatusPie}
                    dataKey='value'
                    nameKey='name'
                    innerRadius={50}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {INTERN_DASHBOARD.taskStatusPie.map(entry => (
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
              {INTERN_DASHBOARD.taskStatusPie.map(item => (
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
