import { type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

interface AuthLayoutProps {
  children: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-12 sm:px-6 lg:px-8'>
      <div className='mx-auto w-full max-w-md'>
        <div className='mb-8 flex justify-center'>
          <Link to='/' className='text-2xl font-bold'>
            Intern Management
          </Link>
        </div>
        {children}
      </div>
    </div>
  )
}
