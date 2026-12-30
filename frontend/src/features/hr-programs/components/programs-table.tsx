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
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
  Users,
} from 'lucide-react'
import {
  DataTableColumnHeader,
  DataTablePagination,
  DataTableToolbar,
} from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  DEPARTMENT_OPTIONS,
  PROGRAM_STATUS_BADGE_CLASS,
  PROGRAM_STATUS_LABELS,
  type InternshipProgramItem,
  type ProgramStatus,
} from '../data/mock-programs'

function formatDateVN(value: string | null): string {
  if (!value) return 'Chưa đặt'
  const parts = value.split('-')
  if (parts.length !== 3) return value
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

type ProgramsTableProps = {
  programs: InternshipProgramItem[]
  pendingCountByProgram: Record<number, number>
  onSelect: (program: InternshipProgramItem) => void
  onEdit: (program: InternshipProgramItem) => void
  onChangeStatus: (program: InternshipProgramItem, nextStatus: ProgramStatus) => void
  onDelete: (program: InternshipProgramItem) => void
}

export function ProgramsTable({
  programs,
  pendingCountByProgram,
  onSelect,
  onEdit,
  onChangeStatus,
  onDelete,
}: ProgramsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [globalFilter, setGlobalFilter] = useState('')

  const columns = useMemo<ColumnDef<InternshipProgramItem>[]>(
    () => [
      {
        accessorKey: 'code',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Mã CT' />
        ),
        cell: ({ row }) => (
          <span className='whitespace-nowrap text-xs font-semibold tabular-nums text-brand-strong'>
            {row.getValue<string>('code')}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Tên chương trình' />
        ),
        cell: ({ row }) => {
          const item = row.original
          const pending = pendingCountByProgram[item.id] ?? 0
          return (
            <div className='max-w-72 space-y-1'>
              <div className='flex items-center gap-2'>
                <p className='truncate font-medium text-foreground'>
                  {item.name}
                </p>
                {pending > 0 && (
                  <Badge
                    variant='outline'
                    className='shrink-0 border-amber-300 bg-amber-100/50 px-1.5 py-0 text-[10px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  >
                    {pending} chờ duyệt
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
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Phòng ban' />
        ),
        cell: ({ row }) => (
          <span className='text-sm text-foreground'>
            {row.getValue<string>('departmentName')}
          </span>
        ),
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'studentCapacity',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Chỉ tiêu' />
        ),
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
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='Trạng thái' />
        ),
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
        filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>Thao tác</span>,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div
              className='flex justify-end'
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
                <DropdownMenuContent align='end' className='w-52'>
                  <DropdownMenuItem onClick={() => onSelect(item)}>
                    <Users className='size-4' />
                    Xem TTS đăng ký
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(item)}>
                    <Pencil className='size-4' />
                    Chỉnh sửa
                  </DropdownMenuItem>
                  {item.status === 'NHAP' && (
                    <DropdownMenuItem
                      onClick={() => onChangeStatus(item, 'DANG_MO')}
                    >
                      <Play className='size-4' />
                      Mở chương trình
                    </DropdownMenuItem>
                  )}
                  {item.status === 'DANG_MO' && (
                    <DropdownMenuItem
                      onClick={() => onChangeStatus(item, 'DA_KET_THUC')}
                    >
                      <CheckCircle2 className='size-4' />
                      Kết thúc chương trình
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className='text-destructive focus:text-destructive'
                    onClick={() => onDelete(item)}
                  >
                    <Trash2 className='size-4' />
                    Xóa chương trình
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [pendingCountByProgram, onSelect, onEdit, onChangeStatus, onDelete]
  )

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: programs,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.trim().toLowerCase()
      if (!q) return true
      return (
        row.original.code.toLowerCase().includes(q) ||
        row.original.name.toLowerCase().includes(q) ||
        row.original.departmentName.toLowerCase().includes(q)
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
        searchPlaceholder='Tìm theo mã, tên chương trình, phòng ban...'
        filters={[
          {
            columnId: 'status',
            title: 'Trạng thái',
            options: (Object.keys(PROGRAM_STATUS_LABELS) as ProgramStatus[]).map(
              status => ({
                label: PROGRAM_STATUS_LABELS[status],
                value: status,
              })
            ),
          },
          {
            columnId: 'departmentName',
            title: 'Phòng ban',
            options: DEPARTMENT_OPTIONS.map(dep => ({
              label: dep.name,
              value: dep.name,
            })),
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

      <DataTablePagination table={table} />
    </div>
  )
}
