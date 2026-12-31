import { Link } from '@tanstack/react-router'
import { ThemeSwitch } from '@/components/theme-switch'

interface AuthLayoutProps {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='relative flex min-h-svh flex-col bg-background text-foreground'>
      <div className='absolute inset-e-4 top-4 z-10'>
        <ThemeSwitch />
      </div>

      <main className='flex flex-1 flex-col items-center justify-center px-4 py-12'>
        <div className='flex w-full max-w-[420px] flex-col gap-6'>
          <Link
            to='/'
            data-brand-logo
            aria-label='Về trang chủ Edunera'
            className='mx-auto flex items-center rounded-md focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
          >
            <img
              src='/images/Simp_Edunera_Logo_256.svg'
              alt='Edunera'
              className='h-9 w-auto object-contain dark:hidden'
            />
            <img
              src='/images/Simp_Edunera_Logo_256_White.svg'
              alt='Edunera'
              className='hidden h-9 w-auto object-contain dark:block'
            />
          </Link>

          {children}
        </div>
      </main>

      <footer className='px-4 py-4 text-center text-xs text-muted-foreground'>
        © 2027 Edunera – Hệ thống quản lý thực tập
      </footer>
    </div>
  )
}
