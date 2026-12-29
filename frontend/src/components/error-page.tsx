import { useNavigate, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ErrorCode = 401 | 403 | 404 | 500 | 503

type ErrorPageProps = React.HTMLAttributes<HTMLDivElement> & {
  code?: ErrorCode | number | string
  title?: string
  description?: React.ReactNode
  minimal?: boolean
  showActions?: boolean
  action?: React.ReactNode
}

const ERROR_PRESETS: Record<
  ErrorCode,
  { title: string; description: string }
> = {
  401: {
    title: 'Unauthorized Access',
    description:
      'Please log in with the appropriate credentials to access this resource.',
  },
  403: {
    title: 'Access Forbidden',
    description:
      "You don't have necessary permission to view this resource.",
  },
  404: {
    title: 'Oops! Page Not Found!',
    description:
      'It seems like the page you are looking for does not exist or might have been removed.',
  },
  500: {
    title: 'Oops! Something went wrong',
    description:
      'We apologize for the inconvenience. Please try again later.',
  },
  503: {
    title: 'Website is under maintenance!',
    description:
      "The site is not available at the moment. We'll be back online shortly.",
  },
}

/**
 * Reusable HTTP error page component with presets for 401, 403, 404, 500, and 503.
 */
export function ErrorPage({
  code = 500,
  title,
  description,
  minimal = false,
  showActions = true,
  action,
  className,
  ...props
}: ErrorPageProps) {
  const navigate = useNavigate()
  const { history } = useRouter()

  const preset =
    typeof code === 'number' && code in ERROR_PRESETS
      ? ERROR_PRESETS[code as ErrorCode]
      : undefined

  const resolvedTitle = title ?? preset?.title ?? 'Something went wrong'
  const resolvedDescription =
    description ?? preset?.description ?? 'Please try again later.'

  return (
    <div className={cn(!minimal && 'h-svh', className)} {...props}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4'>
        {!minimal && (
          <h1 className='text-[7rem] leading-tight font-bold'>{code}</h1>
        )}
        <span className='text-center font-medium'>{resolvedTitle}</span>
        <p className='max-w-md text-center text-muted-foreground'>
          {resolvedDescription}
        </p>
        {!minimal && showActions && (
          <div className='mt-6 flex gap-4'>
            {action ?? (
              <>
                <Button variant='outline' onClick={() => history.go(-1)}>
                  Go Back
                </Button>
                <Button onClick={() => navigate({ to: '/' })}>
                  Back to Home
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export function UnauthorizedError(
  props: Omit<ErrorPageProps, 'code'>
) {
  return <ErrorPage code={401} {...props} />
}

export function ForbiddenError(props: Omit<ErrorPageProps, 'code'>) {
  return <ErrorPage code={403} {...props} />
}

export function NotFoundError(props: Omit<ErrorPageProps, 'code'>) {
  return <ErrorPage code={404} {...props} />
}

export function InternalServerError(
  props: Omit<ErrorPageProps, 'code'>
) {
  return <ErrorPage code={500} {...props} />
}

export function MaintenanceError(props: Omit<ErrorPageProps, 'code'>) {
  return (
    <ErrorPage
      code={503}
      action={<Button variant='outline'>Learn more</Button>}
      {...props}
    />
  )
}
