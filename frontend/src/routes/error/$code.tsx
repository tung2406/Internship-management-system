import { createFileRoute } from '@tanstack/react-router'
import { ErrorPage } from '@/components/error-page'

function ErrorCodeRoute() {
  const { code } = Route.useParams()
  const numericCode = Number(code)
  const resolvedCode = Number.isNaN(numericCode) ? code : numericCode

  return <ErrorPage code={resolvedCode} />
}

export const Route = createFileRoute('/error/$code')({
  component: ErrorCodeRoute,
})
