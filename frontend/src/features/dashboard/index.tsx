import { ForbiddenError } from '@/components/error-page'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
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
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 1 } as React.CSSProperties}
          >
            <Search />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 2 } as React.CSSProperties}
          >
            <HeaderActions />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 3 } as React.CSSProperties}
          >
            <ProfileDropdown variant='expanded' />
          </div>
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-6'>
        <div
          className='animate-stagger-in'
          style={{ '--stagger': 0 } as React.CSSProperties}
        >
          <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
          <p className='text-sm text-muted-foreground'>
            Tổng quan số liệu và công việc của bạn.
          </p>
        </div>

        <Dashboard />
      </Main>
    </>
  )
}
