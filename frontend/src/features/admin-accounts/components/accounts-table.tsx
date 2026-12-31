import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Copy,
  MoreHorizontal,
  Search as SearchIcon,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  DataTableColumnHeader,
  DataTablePagination,
} from '@/components/data-table'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  MANAGED_ROLE_LABELS,
  MANAGED_ROLE_TEXT_CLASS,
  MANAGED_STATUS_LABELS,
  MANAGED_STATUS_TEXT_CLASS,
  type AccountListItem,
  type ManagedAccountRole,
  type ManagedAccountStatus,
} from '../api'

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?'
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatDateVN(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

const ALL_ROLES: ManagedAccountRole[] = ['HR', 'MENTOR', 'THUC_TAP_SINH']
const ALL_STATUSES: ManagedAccountStatus[] = ['HOAT_DONG', 'BI_KHOA']

type AccountsTableProps = {
  accounts: AccountListItem[]
  total: number
  loading: boolean
  roleCounts?: Record<ManagedAccountRole, number>
  statusCounts?: Record<ManagedAccountStatus, number>
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sorting: SortingState
  onSortingChange: (sorting: SortingState) => void
  searchKeyword: string
  onSearchKeywordChange: (value: string) => void
  onSearchSubmit: () => void
  roleFilter: ManagedAccountRole | 'ALL'
  onRoleFilterChange: (value: ManagedAccountRole | 'ALL') => void
  statusFilter: ManagedAccountStatus | 'ALL'
  onStatusFilterChange: (value: ManagedAccountStatus | 'ALL') => void
  onResetFilters: () => void
}

export function AccountsTable({
  accounts,
  total,
  loading,
  roleCounts,
  statusCounts,
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  searchKeyword,
  onSearchKeywordChange,
  onSearchSubmit,
  roleFilter,
  onRoleFilterChange,
  statusFilter,
  onStatusFilterChange,
  onResetFilters,
}: AccountsTableProps) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const hasFilters =
    searchKeyword.trim().length > 0 ||
    roleFilter !== 'ALL' ||
    statusFilter !== 'ALL'

  const columns = useMemo<ColumnDef<AccountListItem>[]>(
    () => [
      {
        accessorKey: 'fullName',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Tài khoản' />
        ),
        cell: ({ row }) => {
          const account = row.original
          return (
            <div className='flex items-center gap-3'>
              <Avatar className='size-8 border'>
                <AvatarFallback className='bg-brand/10 text-xs font-semibold text-brand-strong'>
                  {getInitials(account.fullName)}
                </AvatarFallback>
              </Avatar>
              <span className='truncate font-medium text-foreground'>
                {account.fullName}
              </span>
            </div>
          )
        },
        meta: { className: 'min-w-48', label: 'Tài khoản' },
      },
      {
        accessorKey: 'email',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Email' />
        ),
        cell: ({ row }) => (
          <span className='text-sm text-muted-foreground'>
            {row.getValue<string>('email')}
          </span>
        ),
        meta: { label: 'Email' },
      },
      {
        accessorKey: 'identityNumber',
        enableSorting: false,
        header: 'CCCD',
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-sm tabular-nums text-muted-foreground'>
            {row.original.identityNumber ?? 'Chưa cập nhật'}
          </span>
        ),
        meta: { label: 'CCCD' },
      },
      {
        accessorKey: 'role',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Vai trò' />
        ),
        cell: ({ row }) => {
          const role = row.getValue<ManagedAccountRole>('role')
          return (
            <span className={`text-sm ${MANAGED_ROLE_TEXT_CLASS[role]}`}>
              {MANAGED_ROLE_LABELS[role]}
            </span>
          )
        },
        meta: { label: 'Vai trò' },
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Trạng thái' />
        ),
        cell: ({ row }) => {
          const status = row.getValue<ManagedAccountStatus>('status')
          return (
            <span className={`text-sm ${MANAGED_STATUS_TEXT_CLASS[status]}`}>
              {MANAGED_STATUS_LABELS[status]}
            </span>
          )
        },
        meta: { label: 'Trạng thái' },
      },
      {
        accessorKey: 'createdAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Ngày tạo' />
        ),
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
            {formatDateVN(row.getValue<string>('createdAt'))}
          </span>
        ),
        meta: { label: 'Ngày tạo' },
      },
      {
        id: 'actions',
        header: 'Thao tác',
        cell: ({ row }) => {
          const account = row.original
          return (
            <div className='flex items-center'>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon'
                    className='size-8'
                    aria-label={`Thao tác cho ${account.fullName}`}
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-48'>
                  <DropdownMenuItem
                    onClick={() => {
                      void navigator.clipboard?.writeText(account.email)
                      toast.success(`Đã sao chép ${account.email}`)
                    }}
                  >
                    <Copy className='size-4' />
                    Sao chép email
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    []
  )

  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize))

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: accounts,
    columns,
    pageCount,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    state: {
      pagination,
      sorting,
      columnVisibility,
    },
    onPaginationChange: updater => {
      const next =
        typeof updater === 'function' ? updater(pagination) : updater
      onPaginationChange(next)
    },
    onSortingChange: updater => {
      const next = typeof updater === 'function' ? updater(sorting) : updater
      onSortingChange(next)
    },
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-3 lg:flex-row lg:items-center'>
        <form
          onSubmit={e => {
            e.preventDefault()
            onSearchSubmit()
          }}
          className='flex flex-1 items-center gap-2'
        >
          <div className='relative w-full max-w-sm'>
            <SearchIcon className='pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              value={searchKeyword}
              onChange={e => onSearchKeywordChange(e.target.value)}
              placeholder='Tìm theo họ tên hoặc email...'
              className='ps-8'
            />
          </div>
          <Button type='submit' variant='outline' size='sm'>
            Tìm
          </Button>
        </form>

        <div className='flex flex-wrap items-center gap-2'>
          <Select
            value={roleFilter}
            onValueChange={val =>
              onRoleFilterChange(val as ManagedAccountRole | 'ALL')
            }
          >
            <SelectTrigger className='h-9 w-44'>
              <SelectValue placeholder='Vai trò' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>Tất cả vai trò</SelectItem>
              {ALL_ROLES.map(role => (
                <SelectItem key={role} value={role}>
                  {MANAGED_ROLE_LABELS[role]}
                  {roleCounts ? ` (${roleCounts[role] ?? 0})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={val =>
              onStatusFilterChange(val as ManagedAccountStatus | 'ALL')
            }
          >
            <SelectTrigger className='h-9 w-44'>
              <SelectValue placeholder='Trạng thái' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>Tất cả trạng thái</SelectItem>
              {ALL_STATUSES.map(status => (
                <SelectItem key={status} value={status}>
                  {MANAGED_STATUS_LABELS[status]}
                  {statusCounts ? ` (${statusCounts[status] ?? 0})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={onResetFilters}
              className='h-9 gap-1 px-2 text-muted-foreground'
            >
              Đặt lại
              <X className='size-3.5' />
            </Button>
          )}
        </div>
      </div>

      <div className='overflow-hidden rounded-xl border bg-card'>
        <Table aria-label='Danh sách tài khoản' aria-busy={loading}>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, rowIdx) => (
                <TableRow key={rowIdx}>
                  {columns.map((_, colIdx) => (
                    <TableCell key={colIdx}>
                      <Skeleton className='h-5 w-full' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map(row => (
                <TableRow key={row.original.id}>
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-32 text-center text-sm text-muted-foreground'
                >
                  Không tìm thấy tài khoản phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className='text-sm text-muted-foreground'>
        Tổng cộng {total} tài khoản
      </div>
      <DataTablePagination table={table} />
    </div>
  )
}
