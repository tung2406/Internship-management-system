import { createFileRoute } from '@tanstack/react-router'
import { SchedulePage } from '@/features/intern/schedule'

export const Route = createFileRoute('/intern/schedule')({
  component: SchedulePage,
})
