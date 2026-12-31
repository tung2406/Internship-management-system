import { createFileRoute } from '@tanstack/react-router'
import { ContractsPage } from '@/features/intern/contracts'

export const Route = createFileRoute('/intern/contracts')({
  component: ContractsPage,
})
