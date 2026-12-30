import { useEffect, useState } from 'react'
import type { QueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import {
  InternalServerError,
  NotFoundError,
} from '@/components/error-page'
import { NavigationProgress } from '@/components/navigation-progress'
import { SplashIntro } from '@/components/splash-intro'
import { Toaster } from '@/components/ui/sonner'

function DevtoolsToggle() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        setShow(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (!show) return null

  return (
    <>
      <ReactQueryDevtools buttonPosition='bottom-left' />
      <TanStackRouterDevtools position='bottom-right' />
    </>
  )
}

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: () => (
    <>
      <SplashIntro />
      <NavigationProgress />
      <Outlet />
      <Toaster duration={5000} />
      {import.meta.env.MODE === 'development' && <DevtoolsToggle />}
    </>
  ),
  notFoundComponent: () => <NotFoundError />,
  errorComponent: () => <InternalServerError />,
})
