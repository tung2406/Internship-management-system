import { createFileRoute } from '@tanstack/react-router'
import { AttendancePage } from '@/features/intern/attendance'

export const Route = createFileRoute('/intern/attendance')({
  component: AttendancePage,
})
