import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type PaginationState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  ArrowRightLeft,
  MoreHorizontal,
  Pencil,
  Search as SearchIcon,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { DataTablePagination } from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import type { Department } from '@/features/departments/api'
import {
  PROGRAM_STATUS_BADGE_CLASS,
  PROGRAM_STATUS_LABELS,
  PROGRAM_STATUS_TRANSITIONS,
  canDeleteProgram,
  canEditProgram,
  type InternshipProgramItem,
  type ProgramStatus,
} from '../api'

function formatDateVN(value: string | null): string {
  if (!value) return 'Chưa đặt'
  const parts = value.split('-')
  if (parts.length !== 3) return value
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

type ProgramsTableProps = {
  programs: InternshipProgramItem[]
  total: number
  loading: boolean
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  searchKeyword: string
  onSearchKeywordChange: (value: string) => void
  onSearchSubmit: () => void
  statusFilter: ProgramStatus | 'ALL'
  onStatusFilterChange: (value: ProgramStatus | 'ALL') => void
  departmentFilter: number | 'ALL'
  onDepartmentFilterChange: (value: number | 'ALL') => void
  departments: Department[]
  onResetFilters: () => void
  onSelect: (program: InternshipProgramItem) => void
  onEdit: (program: InternshipProgramItem) => void
  onChangeStatus: (
    program: InternshipProgramItem,
    nextStatus: ProgramStatus
  ) => void
  onDelete: (program: InternshipProgramItem) => void
}

const ALL_STATUSES: ProgramStatus[] = [
  'NHAP',
  'TIEP_NHAN',
  'BAT_DAU',
  'DA_KET_THUC',
  'HUY',
]

export function ProgramsTable({
  programs,
  total,
  loading,
  pagination,
  onPaginationChange,
  searchKeyword,
  onSearchKeywordChange,
  onSearchSubmit,
  statusFilter,
  onStatusFilterChange,
  departmentFilter,
  onDepartmentFilterChange,
  departments,
  onResetFilters,
  onSelect,
  onEdit,
  onChangeStatus,
  onDelete,
}: ProgramsTableProps) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const hasFilters =
    searchKeyword.trim().length > 0 ||
    statusFilter !== 'ALL' ||
    departmentFilter !== 'ALL'

  const columns = useMemo<ColumnDef<InternshipProgramItem>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Mã CT',
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-xs font-semibold tabular-nums text-brand-strong'>
            {row.getValue<string>('code')}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Tên chương trình',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className='max-w-72 space-y-1'>
              <div className='flex items-center gap-2'>
                <p className='truncate font-medium text-foreground'>
                  {item.name}
                </p>
                {item.pendingCount > 0 && (
                  <Badge
                    variant='outline'
                    className='shrink-0 border-amber-300 bg-amber-100/50 px-1.5 py-0 text-[10px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  >
                    {item.pendingCount} chờ duyệt
                  </Badge>
                )}
              </div>
              {item.description && (
                <p className='truncate text-xs text-muted-foreground'>
                  {item.description}
                </p>
              )}
            </div>
          )
        },
        meta: { className: 'min-w-60' },
      },
      {
        accessorKey: 'departmentName',
        header: 'Phòng ban',
        cell: ({ row }) => (
          <span className='text-sm text-foreground'>
            {row.getValue<string>('departmentName')}
          </span>
        ),
      },
      {
        accessorKey: 'studentCapacity',
        header: 'Chỉ tiêu',
        cell: ({ row }) => {
          const { enrolledCount, studentCapacity } = row.original
          const pct = Math.min(
            100,
            Math.round((enrolledCount / Math.max(1, studentCapacity)) * 100)
          )
          return (
            <div className='w-28 space-y-1'>
              <div className='flex items-center justify-between text-xs tabular-nums'>
                <span className='font-medium text-foreground'>
                  {enrolledCount}/{studentCapacity}
                </span>
                <span className='text-muted-foreground'>{pct}%</span>
              </div>
              <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
                <div
                  className='h-full rounded-full bg-brand-strong'
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )
        },
      },
      {
        id: 'period',
        header: 'Thời gian',
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
            {formatDateVN(row.original.startDate)} –{' '}
            {formatDateVN(row.original.endDate)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Trạng thái',
        cell: ({ row }) => {
          const status = row.getValue<ProgramStatus>('status')
          return (
            <Badge
              variant='outline'
              className={PROGRAM_STATUS_BADGE_CLASS[status]}
            >
              {PROGRAM_STATUS_LABELS[status]}
            </Badge>
          )
        },
      },
      {
        id: 'actions',
        header: 'Thao tác',
        cell: ({ row }) => {
          const item = row.original
          const editable = canEditProgram(item.status)
          const deletable = canDeleteProgram(item.status)
          const nextStatuses = PROGRAM_STATUS_TRANSITIONS[item.status]
          return (
            <div
              className='flex items-center'
              onClick={event => event.stopPropagation()}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon'
                    className='size-8'
                    aria-label={`Thao tác cho ${item.name}`}
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-60'>
                  <DropdownMenuItem onClick={() => onSelect(item)}>
                    <Users className='size-4' />
                    Xem TTS đăng ký
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!editable}
                    onClick={() => {
                      if (editable) onEdit(item)
                    }}
                  >
                    <Pencil className='size-4' />
                    {editable ? 'Chỉnh sửa' : 'Không thể sửa'}
                  </DropdownMenuItem>
                  {nextStatuses.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      {nextStatuses.map(nextStatus => (
                        <DropdownMenuItem
                          key={nextStatus}
                          className={
                            nextStatus === 'HUY'
                              ? 'text-destructive focus:text-destructive'
                              : undefined
                          }
                          onClick={() => onChangeStatus(item, nextStatus)}
                        >
                          <ArrowRightLeft className='size-4' />
                          Chuyển sang {PROGRAM_STATUS_LABELS[nextStatus]}
                        </DropdownMenuItem>
                      ))}
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={!deletable}
                    className='text-destructive focus:text-destructive'
                    onClick={() => {
                      if (deletable) onDelete(item)
                    }}
                  >
                    <Trash2 className='size-4' />
                    {deletable
                      ? 'Xóa chương trình'
                      : 'Chỉ xóa khi Nháp / Tiếp nhận'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [onSelect, onEdit, onChangeStatus, onDelete]
  )

  const pageCount = Math.max(1, Math.ceil(total / pagination.pageSize))

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: programs,
    columns,
    pageCount,
    manualPagination: true,
    state: {
      pagination,
      columnVisibility,
    },
    onPaginationChange: updater => {
      const next =
        typeof updater === 'function' ? updater(pagination) : updater
      onPaginationChange(next)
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
              placeholder='Tìm theo mã, tên chương trình, phòng ban...'
              className='ps-8'
            />
          </div>
          <Button type='submit' variant='outline' size='sm'>
            Tìm
          </Button>
        </form>

        <div className='flex flex-wrap items-center gap-2'>
          <Select
            value={statusFilter}
            onValueChange={val =>
              onStatusFilterChange(val as ProgramStatus | 'ALL')
            }
          >
            <SelectTrigger className='h-9 w-40'>
              <SelectValue placeholder='Trạng thái' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>Tất cả trạng thái</SelectItem>
              {ALL_STATUSES.map(status => (
                <SelectItem key={status} value={status}>
                  {PROGRAM_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={departmentFilter === 'ALL' ? 'ALL' : String(departmentFilter)}
            onValueChange={val =>
              onDepartmentFilterChange(val === 'ALL' ? 'ALL' : Number(val))
            }
          >
            <SelectTrigger className='h-9 w-48'>
              <SelectValue placeholder='Phòng ban' />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='ALL'>Tất cả phòng ban</SelectItem>
              {departments.map(dep => (
                <SelectItem key={dep.id} value={String(dep.id)}>
                  {dep.name}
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
        <Table aria-label='Danh sách chương trình thực tập' aria-busy={loading}>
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
                <TableRow
                  key={row.id}
                  onClick={() => onSelect(row.original)}
                  className='cursor-pointer'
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
                  Không tìm thấy chương trình thực tập phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className='text-sm text-muted-foreground'>
        Tổng cộng {total} chương trình
      </div>
      <DataTablePagination table={table} />
    </div>
  )
}
