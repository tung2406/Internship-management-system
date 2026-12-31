import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Copy,
  KeyRound,
  Lock,
  MoreHorizontal,
  Unlock,
} from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
} from '@/components/data-table'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ROLE_LABELS,
  ROLE_TEXT_CLASS,
  STATUS_LABELS,
  STATUS_TEXT_CLASS,
  maskCccd,
  type AccountRole,
  type AccountStatus,
  type AdminAccount,
} from '../data/mock-accounts'

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? '?'
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

type AccountsTableProps = {
  accounts: AdminAccount[]
  onToggleLock: (accountId: string) => void
}

export function AccountsTable({ accounts, onToggleLock }: AccountsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState({})
  const [globalFilter, setGlobalFilter] = useState('')
  const [lockTarget, setLockTarget] = useState<AdminAccount | null>(null)

  const columns = useMemo<ColumnDef<AdminAccount>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && 'indeterminate')
            }
            onCheckedChange={value => table.toggleAllPageRowsSelected(!!value)}
            aria-label='Chọn tất cả'
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={value => row.toggleSelected(!!value)}
            aria-label={`Chọn ${row.original.fullName}`}
          />
        ),
        enableSorting: false,
        enableHiding: false,
      },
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
        accessorKey: 'cccd',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='CCCD' />
        ),
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-sm tabular-nums text-muted-foreground'>
            {maskCccd(row.getValue<string>('cccd'))}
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
          const role = row.getValue<AccountRole>('role')
          return (
            <span className={`text-sm ${ROLE_TEXT_CLASS[role]}`}>
              {ROLE_LABELS[role]}
            </span>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        meta: { label: 'Vai trò' },
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Trạng thái' />
        ),
        cell: ({ row }) => {
          const status = row.getValue<AccountStatus>('status')
          return (
            <span className={`text-sm ${STATUS_TEXT_CLASS[status]}`}>
              {STATUS_LABELS[status]}
            </span>
          )
        },
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
        meta: { label: 'Trạng thái' },
      },
      {
        accessorKey: 'createdAt',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Ngày tạo' />
        ),
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
            {row.getValue<string>('createdAt')}
          </span>
        ),
        meta: { label: 'Ngày tạo' },
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>Thao tác</span>,
        cell: ({ row }) => {
          const account = row.original
          const isLocked = account.status === 'locked'
          return (
            <div className='flex justify-end'>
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
                      navigator.clipboard?.writeText(account.email)
                      toast.success(`Đã sao chép ${account.email}`)
                    }}
                  >
                    <Copy className='size-4' />
                    Sao chép email
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      toast.success(
                        `Đã gửi link đặt lại mật khẩu tới ${account.email}`
                      )
                    }
                  >
                    <KeyRound className='size-4' />
                    Đặt lại mật khẩu
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {isLocked ? (
                    <DropdownMenuItem
                      onClick={() => {
                        onToggleLock(account.id)
                        toast.success(`Đã mở khóa tài khoản ${account.fullName}.`)
                      }}
                    >
                      <Unlock className='size-4' />
                      Mở khóa tài khoản
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      className='text-destructive focus:text-destructive'
                      onClick={() => setLockTarget(account)}
                    >
                      <Lock className='size-4' />
                      Khóa tài khoản
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [onToggleLock]
  )

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: accounts,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.trim().toLowerCase()
      if (!q) return true
      return (
        row.original.fullName.toLowerCase().includes(q) ||
        row.original.email.toLowerCase().includes(q) ||
        row.original.cccd.toLowerCase().includes(q)
      )
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  return (
    <div className='flex flex-col gap-4'>
      <DataTableToolbar
        table={table}
        searchPlaceholder='Tìm theo tên, email, CCCD...'
        filters={[
          {
            columnId: 'role',
            title: 'Vai trò',
            options: (Object.keys(ROLE_LABELS) as AccountRole[]).map(role => ({
              label: ROLE_LABELS[role],
              value: role,
            })),
          },
          {
            columnId: 'status',
            title: 'Trạng thái',
            options: (Object.keys(STATUS_LABELS) as AccountStatus[]).map(
              status => ({
                label: STATUS_LABELS[status],
                value: status,
              })
            ),
          },
        ]}
      />

      <div className='overflow-hidden rounded-md border bg-card'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id} className='whitespace-nowrap'>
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
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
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
                  Không tìm thấy tài khoản phù hợp với bộ lọc hiện tại.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination table={table} />

      <ConfirmDialog
        open={Boolean(lockTarget)}
        onOpenChange={open => {
          if (!open) setLockTarget(null)
        }}
        destructive
        title='Khóa tài khoản người dùng?'
        desc={
          lockTarget
            ? `Tài khoản ${lockTarget.fullName} (${lockTarget.email}) sẽ không thể đăng nhập cho đến khi được mở khóa lại.`
            : ''
        }
        confirmText='Khóa tài khoản'
        handleConfirm={() => {
          if (!lockTarget) return
          onToggleLock(lockTarget.id)
          toast.success(`Đã khóa tài khoản ${lockTarget.fullName}.`)
          setLockTarget(null)
        }}
      />
    </div>
  )
}
