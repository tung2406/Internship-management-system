import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'

export const Route = createFileRoute('/intern')({
  beforeLoad: ({ location }) => requireAuth(location.href, 'intern'),
  component: AuthenticatedLayout,
})
