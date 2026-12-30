import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ location }) => requireAuth(location.href),
  component: AuthenticatedLayout,
})
