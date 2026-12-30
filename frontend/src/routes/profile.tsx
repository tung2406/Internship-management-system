import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { requireAuth } from '@/features/auth/utils'
import { ProfilePage } from '@/features/profile'

export const Route = createFileRoute('/profile')({
  beforeLoad: ({ location }) => requireAuth(location.href),
  component: () => (
    <AuthenticatedLayout>
      <ProfilePage />
    </AuthenticatedLayout>
  ),
})
