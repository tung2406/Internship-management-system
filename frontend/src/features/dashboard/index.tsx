import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  usePreviewRoleStore,
  type DashboardRole,
} from '@/stores/preview-role-store'
import { AdminDashboard } from './components/admin-dashboard'
import { HrDashboard } from './components/hr-dashboard'
import { InternDashboard } from './components/intern-dashboard'
import { MentorDashboard } from './components/mentor-dashboard'

export function DashboardPage() {
  const { role, setRole } = usePreviewRoleStore()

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
          className='animate-stagger-in flex flex-col justify-between gap-4 sm:flex-row sm:items-center'
          style={{ '--stagger': 0 } as React.CSSProperties}
        >
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
            <p className='text-sm text-muted-foreground'>
              Tổng quan số liệu, công việc và biểu đồ theo từng vai trò.
            </p>
          </div>

          <Tabs
            value={role}
            onValueChange={val => setRole(val as DashboardRole)}
            className='w-fit'
          >
            <TabsList>
              <TabsTrigger value='intern'>Intern</TabsTrigger>
              <TabsTrigger value='mentor'>Mentor</TabsTrigger>
              <TabsTrigger value='hr'>HR</TabsTrigger>
              <TabsTrigger value='admin'>Admin</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <Tabs value={role} className='flex-1'>
          <TabsContent value='intern' className='mt-0'>
            <InternDashboard />
          </TabsContent>
          <TabsContent value='mentor' className='mt-0'>
            <MentorDashboard />
          </TabsContent>
          <TabsContent value='hr' className='mt-0'>
            <HrDashboard />
          </TabsContent>
          <TabsContent value='admin' className='mt-0'>
            <AdminDashboard />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
