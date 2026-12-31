import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Button } from '@/components/ui/button'
import { AccountsTable } from './components/accounts-table'
import { INITIAL_ACCOUNTS, type AdminAccount } from './data/mock-accounts'

export function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<AdminAccount[]>(INITIAL_ACCOUNTS)

  const handleToggleLock = (accountId: string) => {
    setAccounts(prev =>
      prev.map(acc =>
        acc.id === accountId
          ? {
              ...acc,
              status: acc.status === 'locked' ? 'active' : 'locked',
            }
          : acc
      )
    )
  }

  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 1 } as React.CSSProperties}
          >
            <Search />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 2 } as React.CSSProperties}
          >
            <HeaderActions />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 3 } as React.CSSProperties}
          >
            <ProfileDropdown variant='expanded' />
          </div>
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-6'>
        <div
          className='animate-stagger-in flex flex-col justify-between gap-4 sm:flex-row sm:items-center'
          style={{ '--stagger': 0 } as React.CSSProperties}
        >
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>
              Tài khoản người dùng
            </h1>
            <p className='text-sm text-muted-foreground'>
              Quản lý danh sách tài khoản Admin, HR, Mentor và Thực tập sinh.
            </p>
          </div>
          <Button
            onClick={() =>
              toast.info('Modal tạo tài khoản mới sẽ được gắn tại đây.')
            }
            className='w-fit gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            <Plus className='size-4' />
            Tạo tài khoản mới
          </Button>
        </div>

        <div
          className='animate-stagger-in'
          style={{ '--stagger': 1 } as React.CSSProperties}
        >
          <AccountsTable accounts={accounts} onToggleLock={handleToggleLock} />
        </div>
      </Main>
    </>
  )
}
