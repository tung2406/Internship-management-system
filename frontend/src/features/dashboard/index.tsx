import { ForbiddenError } from '@/components/error-page'
import { PageLayout } from '@/components/layout/page-layout'
import { useDashboardRole } from '@/stores/auth-store'
import { AdminDashboard } from './components/admin-dashboard'
import { HrDashboard } from './components/hr-dashboard'
import { InternDashboard } from './components/intern-dashboard'
import { MentorDashboard } from './components/mentor-dashboard'

const dashboards = {
  intern: InternDashboard,
  mentor: MentorDashboard,
  hr: HrDashboard,
  admin: AdminDashboard,
}

export function DashboardPage() {
  const role = useDashboardRole()
  if (!role) return <ForbiddenError />
  const Dashboard = dashboards[role]

  return (
    <PageLayout
      title='Dashboard'
      description={
        role === 'hr'
          ? 'Hồ sơ và chương trình đang mở dùng dữ liệu hệ thống. Các thống kê khác là dữ liệu mẫu.'
          : 'Hồ sơ dùng dữ liệu hệ thống. Các thống kê và công việc bên dưới là dữ liệu mẫu.'
      }
    >
      <Dashboard />
    </PageLayout>
  )
}
