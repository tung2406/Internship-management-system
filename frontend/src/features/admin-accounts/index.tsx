import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { PaginationState, SortingState } from '@tanstack/react-table'
import { AlertCircle, Plus, RefreshCw } from 'lucide-react'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import {
  accountError,
  accountsQueryKey,
  listAccounts,
  type AccountSortBy,
  type ManagedAccountRole,
  type ManagedAccountStatus,
} from './api'
import { AccountsTable } from './components/accounts-table'
import { CreateAccountDialog } from './components/create-account-dialog'

const SORTABLE_FIELDS = new Set<AccountSortBy>([
  'fullName',
  'email',
  'role',
  'status',
  'createdAt',
])

export function AdminAccountsPage() {
  const [creating, setCreating] = useState(false)
  const accountNo = useAuthStore(s => s.auth.user?.accountNo)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<ManagedAccountRole | 'ALL'>(
    'ALL'
  )
  const [statusFilter, setStatusFilter] = useState<
    ManagedAccountStatus | 'ALL'
  >('ALL')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'createdAt', desc: true },
  ])

  const activeSort = sorting[0]
  const sortBy: AccountSortBy =
    activeSort && SORTABLE_FIELDS.has(activeSort.id as AccountSortBy)
      ? (activeSort.id as AccountSortBy)
      : 'createdAt'
  const sortOrder: 'asc' | 'desc' = activeSort?.desc === false ? 'asc' : 'desc'

  const accountsQuery = useQuery({
    queryKey: [
      ...accountsQueryKey,
      accountNo,
      appliedSearch,
      roleFilter,
      statusFilter,
      pagination,
      sortBy,
      sortOrder,
    ],
    queryFn: () =>
      listAccounts({
        q: appliedSearch || undefined,
        roles: roleFilter === 'ALL' ? undefined : [roleFilter],
        statuses: statusFilter === 'ALL' ? undefined : [statusFilter],
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
        sortBy,
        sortOrder,
      }),
  })

  const handleResetFilters = () => {
    setSearchKeyword('')
    setAppliedSearch('')
    setRoleFilter('ALL')
    setStatusFilter('ALL')
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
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
              Quản lý danh sách tài khoản HR, Mentor và Thực tập sinh.
            </p>
          </div>
          <Button
            onClick={() => setCreating(true)}
            className='w-fit gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            <Plus className='size-4' />
            Tạo tài khoản mới
          </Button>
        </div>

        {accountsQuery.isError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertTitle>Không thể tải danh sách tài khoản</AlertTitle>
            <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
              <span>{accountError(accountsQuery.error)}</span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => void accountsQuery.refetch()}
                loading={accountsQuery.isFetching}
                className='gap-1.5'
              >
                <RefreshCw className='size-3.5' />
                Thử lại
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div
          className='animate-stagger-in'
          style={{ '--stagger': 1 } as React.CSSProperties}
        >
          <AccountsTable
            accounts={accountsQuery.data?.items ?? []}
            total={accountsQuery.data?.total ?? 0}
            loading={accountsQuery.isLoading}
            roleCounts={accountsQuery.data?.roleCounts}
            statusCounts={accountsQuery.data?.statusCounts}
            pagination={pagination}
            onPaginationChange={setPagination}
            sorting={sorting}
            onSortingChange={next => {
              setSorting(next)
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            searchKeyword={searchKeyword}
            onSearchKeywordChange={setSearchKeyword}
            onSearchSubmit={() => {
              setAppliedSearch(searchKeyword.trim())
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            roleFilter={roleFilter}
            onRoleFilterChange={value => {
              setRoleFilter(value)
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            statusFilter={statusFilter}
            onStatusFilterChange={value => {
              setStatusFilter(value)
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            onResetFilters={handleResetFilters}
          />
        </div>
      </Main>
      {creating && <CreateAccountDialog onClose={() => setCreating(false)} />}
    </>
  )
}
