import { createFileRoute } from '@tanstack/react-router'
import { HrProgramsPage } from '@/features/hr-programs'

export const Route = createFileRoute('/hr/programs')({
  component: HrProgramsPage,
})
