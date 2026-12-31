import { createFileRoute } from '@tanstack/react-router'
import { ReportsPage } from '@/features/intern/reports'

export const Route = createFileRoute('/intern/reports')({
  component: ReportsPage,
})
