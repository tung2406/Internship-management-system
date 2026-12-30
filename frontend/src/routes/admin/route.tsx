import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ location }) => requireAuth(location.href, 'admin'),
  component: AuthenticatedLayout,
})
