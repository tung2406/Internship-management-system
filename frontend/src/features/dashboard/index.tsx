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
      description='Tổng quan số liệu và công việc của bạn.'
    >
      <Dashboard />
    </PageLayout>
  )
}
