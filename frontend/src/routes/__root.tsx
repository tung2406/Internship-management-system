import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { DevtoolsToggle } from '@/components/devtools-toggle'
import {
  InternalServerError,
  NotFoundError,
} from '@/components/error-page'
import { NavigationProgress } from '@/components/navigation-progress'
import { SplashIntro } from '@/components/splash-intro'
import { Toaster } from '@/components/ui/sonner'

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
