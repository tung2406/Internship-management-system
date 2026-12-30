import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import ReactDOM from 'react-dom/client'
import { Button } from './components/ui/button'
import { DirectionProvider } from './context/direction-provider'
import { FontProvider } from './context/font-provider'
import { ThemeProvider } from './context/theme-provider'
import { restoreSession } from './lib/api-client'
import { routeTree } from './routeTree.gen'
import './styles/index.css'

const queryClient = new QueryClient()

const sessionReady = await restoreSession()

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FontProvider>
            <DirectionProvider>
              {sessionReady ? (
                <RouterProvider router={router} />
              ) : (
                <main className='flex min-h-screen flex-col items-center justify-center gap-4'>
                  <p role='alert'>Chưa thể khôi phục phiên đăng nhập.</p>
                  <Button onClick={() => window.location.reload()}>
                    Thử lại
                  </Button>
                </main>
              )}
            </DirectionProvider>
          </FontProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}
