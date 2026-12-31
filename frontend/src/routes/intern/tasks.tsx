import { createFileRoute } from '@tanstack/react-router'
import { TasksPage } from '@/features/intern/tasks'

export const Route = createFileRoute('/intern/tasks')({
  component: TasksPage,
})
