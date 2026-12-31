import { createFileRoute } from '@tanstack/react-router'
import { HrProgramsPage } from '@/features/hr-programs'

export const Route = createFileRoute('/hr/programs')({
  validateSearch: (search: Record<string, unknown>): { create?: boolean } => ({
    create:
      search.create === true || search.create === 'true' || search.create === '1'
        ? true
        : undefined,
  }),
  component: HrProgramsPage,
})
