import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <main className='mx-auto flex min-h-svh max-w-7xl flex-col justify-center px-4 py-6'>
      <div className='rounded-xl border bg-card p-6 text-card-foreground'>
        <h1 className='text-2xl font-bold tracking-tight'>
          Intern Management System
        </h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          Template sẵn sàng. Tạo trang mới trong src/routes/ và src/features/ để
          bắt đầu.
        </p>
      </div>
    </main>
  )
}
