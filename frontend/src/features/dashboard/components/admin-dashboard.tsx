import {
  Activity,
  DatabaseBackup,
  PlugZap,
  ShieldCheck,
  Users,
} from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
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
import { ADMIN_DASHBOARD } from '../data/mock-dashboard'

const KPI_ICONS = [Users, ShieldCheck, PlugZap, DatabaseBackup]

const LOG_STATUS_CLASS = {
  'Thành công':
    'bg-teal-100/30 text-teal-900 border-teal-200 dark:text-teal-200 dark:border-teal-800',
  'Cảnh báo':
    'bg-amber-100/50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800',
  Lỗi: 'bg-destructive/10 text-destructive border-destructive/20 dark:bg-destructive/50 dark:text-primary',
}

export function AdminDashboard() {
  return (
    <div className='space-y-6'>
      {/* 4 System Admin KPI Cards (US37–US41) */}
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {ADMIN_DASHBOARD.kpis.map((kpi, idx) => {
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

      {/* Audit Log (US42) + Integration Sync Status (US37, US38) */}
      <div className='grid gap-6 lg:grid-cols-12'>
        <Card
          className='animate-stagger-in shadow-none lg:col-span-8'
          style={{ '--stagger': 5 } as React.CSSProperties}
        >
          <CardHeader className='flex flex-row items-start justify-between gap-2'>
            <div>
              <CardTitle className='flex items-center gap-2'>
                <Activity className='size-5 text-brand-strong' />
                Nhật ký hoạt động gần đây (Audit Log)
              </CardTitle>
              <CardDescription>
                Top 8 thao tác hệ thống mới nhất
              </CardDescription>
            </div>
            <Button variant='ghost' size='sm' className='text-brand-strong'>
              Xem tất cả
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Người thực hiện</TableHead>
                  <TableHead>Hành động</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ADMIN_DASHBOARD.auditLogs.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className='font-mono text-xs'>
                      {log.actor}
                    </TableCell>
                    <TableCell className='text-sm'>{log.action}</TableCell>
                    <TableCell className='whitespace-nowrap text-xs text-muted-foreground'>
                      {log.time}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant='outline'
                        className={LOG_STATUS_CLASS[log.status]}
                      >
                        {log.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card
          className='animate-stagger-in shadow-none lg:col-span-4'
          style={{ '--stagger': 6 } as React.CSSProperties}
        >
          <CardHeader>
            <CardTitle className='flex items-center gap-2'>
              <PlugZap className='size-5 text-brand-strong' />
              Tình trạng đồng bộ tích hợp
            </CardTitle>
            <CardDescription>
              Kết nối HRM &amp; thiết bị chấm công QR/thẻ
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-3'>
            {ADMIN_DASHBOARD.integrations.map(intg => (
              <div
                key={intg.name}
                className='space-y-2 rounded-lg border bg-muted/30 p-4 text-sm'
              >
                <div className='flex items-start justify-between gap-2'>
                  <p className='font-semibold'>{intg.name}</p>
                  <Badge
                    variant='outline'
                    className='shrink-0 border-teal-200 bg-teal-100/30 text-teal-900 dark:border-teal-800 dark:text-teal-200'
                  >
                    {intg.status}
                  </Badge>
                </div>
                <p className='text-xs text-muted-foreground'>{intg.detail}</p>
                <p className='text-[11px] text-muted-foreground'>
                  Đồng bộ gần nhất: {intg.lastSync}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* System Activity / Login Trend Line Chart (US42) */}
      <Card
        className='animate-stagger-in shadow-none'
        style={{ '--stagger': 7 } as React.CSSProperties}
      >
        <CardHeader>
          <CardTitle>Lượng thao tác &amp; lượt đăng nhập theo ngày</CardTitle>
          <CardDescription>Dữ liệu tổng hợp từ nhật ký hệ thống</CardDescription>
        </CardHeader>
        <CardContent className='h-[280px]'>
          <ResponsiveContainer width='100%' height='100%'>
            <LineChart
              data={ADMIN_DASHBOARD.activityTrend}
              margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray='3 3' className='stroke-border' />
              <XAxis dataKey='day' tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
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
                dataKey='actions'
                name='Lượng thao tác'
                stroke='var(--brand)'
                strokeWidth={2.5}
              />
              <Line
                type='monotone'
                dataKey='logins'
                name='Lượt đăng nhập'
                stroke='#0d9488'
                strokeWidth={2.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
