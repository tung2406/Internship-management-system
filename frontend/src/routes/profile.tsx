import { createFileRoute } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { ProfilePage } from '@/features/profile'

export const Route = createFileRoute('/profile')({
  component: () => (
    <AuthenticatedLayout>
      <ProfilePage />
    </AuthenticatedLayout>
  ),
})
