import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'

export const Route = createFileRoute('/hr')({
  beforeLoad: ({ location }) => requireAuth(location.href, 'hr'),
  component: AuthenticatedLayout,
})
