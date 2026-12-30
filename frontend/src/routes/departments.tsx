import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { DepartmentsPage } from '@/features/departments'
import { getDashboardRole } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'

export const Route = createFileRoute('/departments')({
  beforeLoad: ({ location }) => {
    const { accessToken, user } = useAuthStore.getState().auth
    if (!accessToken) {
      throw redirect({ to: '/sign-in', search: { redirect: location.href } })
    }
    const role = getDashboardRole(user?.role)
    if (role !== 'admin' && role !== 'hr') throw redirect({ to: '/dashboard' })
  },
  component: () => (
    <AuthenticatedLayout>
      <DepartmentsPage />
    </AuthenticatedLayout>
  ),
})
