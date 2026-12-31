import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/intern/')({
  beforeLoad: () => {
    throw redirect({ to: '/dashboard', replace: true })
  },
})
