import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'
import { DepartmentsPage } from '@/features/departments'

export const Route = createFileRoute('/departments')({
  beforeLoad: ({ location }) => requireAuth(location.href, 'admin', 'hr'),
  component: () => (
    <AuthenticatedLayout>
      <DepartmentsPage />
    </AuthenticatedLayout>
  ),
})
