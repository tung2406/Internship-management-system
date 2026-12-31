import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PaginationState } from '@tanstack/react-table'
import { Plus, Search as SearchIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDashboardRole } from '@/stores/auth-store'
import {
  deleteDepartment,
  departmentError,
  departmentQueryKey,
  listDepartments,
  type Department,
} from './api'
import { DepartmentForm } from './components/department-form'
import { DepartmentsTable } from './components/departments-table'

export function DepartmentsPage() {
  const client = useQueryClient()
  const role = useDashboardRole()
  const canManage = role === 'admin' || role === 'hr'
  const [keyword, setKeyword] = useState('')
  const [q, setQ] = useState('')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [editing, setEditing] = useState<Department | null | undefined>()
  const [deleting, setDeleting] = useState<Department | null>(null)
  const list = useQuery({
    queryKey: [...departmentQueryKey, q, pagination],
    queryFn: () =>
      listDepartments(q, pagination.pageIndex + 1, pagination.pageSize),
  })
  const totalDepartments = useQuery({
    queryKey: [...departmentQueryKey, 'total'],
    queryFn: async () => (await listDepartments('', 1, 1)).total,
    enabled: Boolean(q),
  })
  const remove = useMutation({
    mutationFn: deleteDepartment,
    onSuccess: async () => {
      if (list.data?.items.length === 1 && pagination.pageIndex > 0) {
        setPagination(previous => ({
          ...previous,
          pageIndex: previous.pageIndex - 1,
        }))
      }
      await client.invalidateQueries({ queryKey: departmentQueryKey })
      setDeleting(null)
      toast.success('Đã xóa phòng ban.')
    },
  })
  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <Search />
          <HeaderActions />
          <ProfileDropdown variant='expanded' />
        </div>
      </Header>
      <Main className='flex flex-1 flex-col gap-6'>
        <div className='animate-stagger-in flex flex-col justify-between gap-4 sm:flex-row sm:items-center'>
          <div>
            <p className='mb-1 text-sm text-muted-foreground'>
              Tổ chức thực tập
            </p>
            <h1 className='text-2xl font-bold tracking-tight'>
              Quản lý phòng ban
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              Quản lý thông tin các phòng ban trong tổ chức.
            </p>
          </div>
          {canManage && (
            <Button
              className='w-fit gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
              onClick={() => setEditing(null)}
            >
              <Plus className='size-4' />
              Thêm phòng ban
            </Button>
          )}
        </div>
        <section
          aria-label='Tổng quan danh sách phòng ban'
          className='animate-stagger-in flex flex-col gap-4 rounded-xl border bg-card px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between'
          style={{ '--stagger': 1 } as React.CSSProperties}
        >
          <h2 className='flex shrink-0 items-center gap-3 text-base font-semibold tracking-tight'>
            Tất cả phòng ban
            <Badge className='border-transparent bg-blue-100 px-2.5 text-base font-semibold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'>
              {(q ? totalDepartments.data : list.data?.total) ?? '…'}
            </Badge>
          </h2>
          <form
            role='search'
            className='flex w-full items-center gap-2 sm:max-w-lg'
            onSubmit={event => {
              event.preventDefault()
              setQ(keyword.trim())
              setPagination(previous => ({ ...previous, pageIndex: 0 }))
            }}
          >
            <div className='relative w-full'>
              <button
                type='submit'
                aria-label='Tìm kiếm phòng ban'
                className='absolute inset-y-0 left-0 flex w-11 items-center justify-center rounded-l-md text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring'
              >
                <SearchIcon className='size-5' />
              </button>
              <Input
                aria-label='Tìm phòng ban theo mã hoặc tên'
                placeholder='Tìm theo mã hoặc tên phòng ban'
                maxLength={150}
                value={keyword}
                onChange={event => setKeyword(event.target.value)}
                className='h-10 bg-muted/30 pl-11'
              />
            </div>
            {(keyword || q) && (
              <Button
                type='button'
                variant='ghost'
                onClick={() => {
                  setKeyword('')
                  setQ('')
                  setPagination(previous => ({ ...previous, pageIndex: 0 }))
                }}
              >
                Xóa bộ lọc
              </Button>
            )}
          </form>
        </section>
        {list.isError ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-wrap items-center gap-3'>
              {departmentError(list.error)}
              <Button
                variant='outline'
                size='sm'
                onClick={() => void list.refetch()}
              >
                Thử lại
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 2 } as React.CSSProperties}
          >
            <DepartmentsTable
              canManage={canManage}
              items={list.data?.items ?? []}
              total={list.data?.total ?? 0}
              pagination={pagination}
              onPaginationChange={updater =>
                setPagination(previous => {
                  const next =
                    typeof updater === 'function' ? updater(previous) : updater
                  return next.pageSize !== previous.pageSize
                    ? { ...next, pageIndex: 0 }
                    : next
                })
              }
              onEdit={setEditing}
              onDelete={department => {
                remove.reset()
                setDeleting(department)
              }}
              loading={list.isFetching}
            />
          </div>
        )}
      </Main>
      {canManage && editing !== undefined && (
        <DepartmentForm
          department={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
      <ConfirmDialog
        open={canManage && deleting !== null}
        onOpenChange={open => {
          if (!open && !remove.isPending) setDeleting(null)
        }}
        title='Xóa phòng ban?'
        desc={
          <>
            Bạn có chắc muốn xóa phòng ban <strong>{deleting?.name}</strong>?
            Thao tác này không thể hoàn tác.
          </>
        }
        destructive
        confirmText={remove.isPending ? 'Đang xóa…' : 'Xóa phòng ban'}
        isLoading={remove.isPending}
        handleConfirm={() => {
          if (canManage && deleting && !remove.isPending)
            remove.mutate(deleting.id)
        }}
      >
        {remove.isError && (
          <Alert variant='destructive'>
            <AlertDescription>{departmentError(remove.error)}</AlertDescription>
          </Alert>
        )}
      </ConfirmDialog>
    </>
  )
}
