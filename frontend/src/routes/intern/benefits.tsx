import { createFileRoute } from '@tanstack/react-router'
import { BenefitsPage } from '@/features/intern/benefits'

export const Route = createFileRoute('/intern/benefits')({
  component: BenefitsPage,
})
