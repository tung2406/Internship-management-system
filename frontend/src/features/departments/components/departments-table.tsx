import { useMemo } from 'react'
import {
  createTable,
  flexRender,
  getCoreRowModel,
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
} from '@tanstack/react-table'
import { Building2, Pencil, Trash2 } from 'lucide-react'
import { DataTablePagination } from '@/components/data-table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Department } from '../api'

export function DepartmentsTable({
  canManage,
  items,
  total,
  pagination,
  onPaginationChange,
  onEdit,
  onDelete,
  loading,
}: {
  canManage: boolean
  items: Department[]
  total: number
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>
  onEdit: (department: Department) => void
  onDelete: (department: Department) => void
  loading: boolean
}) {
  const columns = useMemo<ColumnDef<Department>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Mã phòng ban',
        cell: ({ row }) => (
          <span className='font-medium text-brand-strong'>
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Tên phòng ban',
        cell: ({ row }) => (
          <span className='font-medium'>{row.original.name}</span>
        ),
      },
      {
        accessorKey: 'description',
        header: 'Mô tả',
        cell: ({ row }) => (
          <p className='max-w-lg min-w-40 break-words whitespace-pre-wrap text-muted-foreground'>
            {row.original.description || '—'}
          </p>
        ),
      },
      {
        id: 'actions',
        header: 'Thao tác',
        cell: ({ row }) => (
          <div className='flex gap-1'>
            <Button
              variant='ghost'
              size='icon'
              aria-label={`Sửa ${row.original.name}`}
              onClick={() => onEdit(row.original)}
            >
              <Pencil className='size-4' />
            </Button>
            <Button
              variant='ghost'
              size='icon'
              className='text-destructive hover:text-destructive'
              aria-label={`Xóa ${row.original.name}`}
              onClick={() => onDelete(row.original)}
            >
              <Trash2 className='size-4' />
            </Button>
          </div>
        ),
      },
    ],
    [onEdit, onDelete]
  )
  // Pagination and permissions come from the parent. Build a new table when
  // those inputs change so memoized children always see the current state.
  const table = useMemo(() => {
    const instance = createTable({
      data: items,
      columns,
      getCoreRowModel: getCoreRowModel(),
      manualPagination: true,
      pageCount: Math.max(1, Math.ceil(total / pagination.pageSize)),
      initialState: { pagination, columnVisibility: { actions: canManage } },
      state: {},
      onStateChange: () => {},
      onPaginationChange,
      renderFallbackValue: null,
    })
    instance.setOptions(options => ({ ...options, state: instance.initialState }))
    return instance
  }, [items, columns, total, pagination, canManage, onPaginationChange])
  return (
    <div className='space-y-4'>
      <div className='overflow-hidden rounded-xl border bg-card'>
        <Table aria-label='Danh sách phòng ban' aria-busy={loading}>
          <TableHeader>
            {table.getHeaderGroups().map(group => (
              <TableRow key={group.id}>
                {group.headers.map(header => (
                  <TableHead key={header.id}>
                    {flexRender(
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
                  {table.getVisibleLeafColumns().map((col, colIdx) => (
                    <TableCell key={`${rowIdx}-${col.id}-${colIdx}`}>
                      <Skeleton className='h-5 w-full' />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : items.length ? (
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
                  colSpan={table.getVisibleLeafColumns().length}
                  className='h-48 text-center'
                >
                  <Building2 className='mx-auto mb-3 size-8 text-muted-foreground' />
                  <p className='font-medium'>Không có phòng ban phù hợp</p>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {canManage
                      ? 'Thử thay đổi từ khóa hoặc thêm phòng ban mới.'
                      : 'Thử thay đổi từ khóa tìm kiếm.'}
                  </p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className='text-sm text-muted-foreground'>
        Tổng cộng {total} phòng ban
      </div>
      <DataTablePagination table={table} />
    </div>
  )
}
