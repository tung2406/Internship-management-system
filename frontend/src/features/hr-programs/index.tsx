import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type { PaginationState } from '@tanstack/react-table'
import { AlertCircle, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  departmentQueryKey,
  listDepartmentOptions,
} from '@/features/departments/api'
import {
  PROGRAM_STATUS_LABELS,
  createInternshipProgram,
  deleteInternshipProgram,
  internshipProgramsQueryKey,
  listInternshipPrograms,
  programError,
  updateInternshipProgram,
  type CreateInternshipProgramInput,
  type InternshipProgramItem,
  type ProgramStatus,
  type UpdateInternshipProgramInput,
} from './api'
import { ProgramApplicantsSheet } from './components/program-applicants-sheet'
import { ProgramFormDialog } from './components/program-form-dialog'
import { ProgramUpdateConfirmDialog } from './components/program-update-confirm-dialog'
import { ProgramsTable } from './components/programs-table'
import {
  APPLICANT_STATUS_LABELS,
  INITIAL_APPLICANTS,
  type ApplicantStatus,
  type ProgramApplicant,
} from './data/mock-programs'

export function HrProgramsPage() {
  const queryClient = useQueryClient()
  const { create: shouldOpenCreate } = useSearch({ from: '/hr/programs' })
  const navigate = useNavigate({ from: '/hr/programs' })

  const [searchKeyword, setSearchKeyword] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProgramStatus | 'ALL'>('ALL')
  const [departmentFilter, setDepartmentFilter] = useState<number | 'ALL'>(
    'ALL'
  )
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const [dialogOpen, setDialogOpen] = useState(Boolean(shouldOpenCreate))
  const [editing, setEditing] = useState<InternshipProgramItem | null>(null)
  const [statusChange, setStatusChange] = useState<{
    program: InternshipProgramItem
    nextStatus: ProgramStatus
  } | null>(null)
  const [deleting, setDeleting] = useState<InternshipProgramItem | null>(null)
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(
    null
  )

  useEffect(() => {
    if (shouldOpenCreate) {
      void navigate({ search: {}, replace: true })
    }
  }, [shouldOpenCreate, navigate])

  // shortcut: danh sách hồ sơ đăng ký vẫn dùng mock vì BE chưa có API liệt kê/duyệt hồ sơ
  const [applicants, setApplicants] =
    useState<ProgramApplicant[]>(INITIAL_APPLICANTS)

  const programsQuery = useQuery({
    queryKey: [
      ...internshipProgramsQueryKey,
      appliedSearch,
      statusFilter,
      departmentFilter,
      pagination,
    ],
    queryFn: () =>
      listInternshipPrograms({
        q: appliedSearch || undefined,
        statuses: statusFilter === 'ALL' ? undefined : [statusFilter],
        departmentIds:
          departmentFilter === 'ALL' ? undefined : [departmentFilter],
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
      }),
  })

  const departmentsQuery = useQuery({
    queryKey: [...departmentQueryKey, 'options'],
    queryFn: listDepartmentOptions,
    staleTime: 60_000,
  })

  const createMutation = useMutation({
    mutationFn: createInternshipProgram,
    onSuccess: async (_created, input) => {
      setPagination(prev => ({ ...prev, pageIndex: 0 }))
      await queryClient.invalidateQueries({
        queryKey: internshipProgramsQueryKey,
      })
      toast.success(`Đã tạo chương trình ${input.code}.`)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: number
      input: UpdateInternshipProgramInput
    }) => updateInternshipProgram(id, input),
    onSuccess: async (_updated, variables) => {
      await queryClient.invalidateQueries({
        queryKey: internshipProgramsQueryKey,
      })
      if (variables.input.status && Object.keys(variables.input).length === 1) {
        toast.success(
          `Đã chuyển trạng thái sang "${PROGRAM_STATUS_LABELS[variables.input.status]}".`
        )
      } else {
        toast.success('Đã cập nhật chương trình thực tập.')
      }
    },
    onError: error => {
      toast.error(programError(error))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteInternshipProgram,
    onSuccess: async (_data, deletedId) => {
      const currentItems = programsQuery.data?.items ?? []
      if (currentItems.length === 1 && pagination.pageIndex > 0) {
        setPagination(prev => ({ ...prev, pageIndex: prev.pageIndex - 1 }))
      }
      if (selectedProgramId === deletedId) {
        setSelectedProgramId(null)
      }
      await queryClient.invalidateQueries({
        queryKey: internshipProgramsQueryKey,
      })
      toast.success(`Đã xóa chương trình ${deleting?.code ?? ''}.`.trim())
      setDeleting(null)
    },
    onError: error => {
      toast.error(programError(error))
    },
  })

  const programs = useMemo(
    () => programsQuery.data?.items ?? [],
    [programsQuery.data?.items]
  )
  const total = programsQuery.data?.total ?? 0
  const departments = useMemo(
    () => departmentsQuery.data ?? [],
    [departmentsQuery.data]
  )

  const selectedProgram = useMemo(
    () => programs.find(p => p.id === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  )

  const selectedApplicants = useMemo(
    () =>
      selectedProgramId === null
        ? []
        : applicants.filter(a => a.programId === selectedProgramId),
    [applicants, selectedProgramId]
  )

  const openCreate = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (program: InternshipProgramItem) => {
    setEditing(program)
    setDialogOpen(true)
  }

  const handleCreateSubmit = async (input: CreateInternshipProgramInput) => {
    await createMutation.mutateAsync(input)
  }

  const handleUpdateSubmit = async (
    id: number,
    input: UpdateInternshipProgramInput
  ) => {
    await updateMutation.mutateAsync({ id, input })
  }

  const handleChangeStatus = (
    program: InternshipProgramItem,
    nextStatus: ProgramStatus
  ) => {
    setStatusChange({ program, nextStatus })
  }

  const handleConfirmStatusChange = async () => {
    if (!statusChange) return
    try {
      await updateMutation.mutateAsync({
        id: statusChange.program.id,
        input: { status: statusChange.nextStatus },
      })
      setStatusChange(null)
    } catch {
      setStatusChange(null)
    }
  }

  const handleUpdateApplicantStatus = (
    applicant: ProgramApplicant,
    nextStatus: ApplicantStatus
  ) => {
    if (applicant.status === nextStatus) return
    setApplicants(prev =>
      prev.map(a => (a.id === applicant.id ? { ...a, status: nextStatus } : a))
    )
    toast.info(
      `Dữ liệu mẫu · ${applicant.fullName} · ${APPLICANT_STATUS_LABELS[nextStatus]}. Thay đổi chỉ hiển thị trên trang này.`
    )
  }

  const handleResetFilters = () => {
    setSearchKeyword('')
    setAppliedSearch('')
    setStatusFilter('ALL')
    setDepartmentFilter('ALL')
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
            <p className='mb-1 text-sm text-muted-foreground'>
              Tổ chức thực tập
            </p>
            <h1 className='text-2xl font-bold tracking-tight'>
              Chương trình thực tập
            </h1>
            <p className='mt-1 text-sm text-muted-foreground'>
              Quản lý danh sách, tạo mới, chỉnh sửa và xóa chương trình thực tập
              theo dữ liệu hệ thống.
            </p>
          </div>

          <Button
            onClick={openCreate}
            className='w-fit gap-2 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            <Plus className='size-4' />
            Tạo chương trình
          </Button>
        </div>

        {departmentsQuery.isError && (
          <Alert variant='destructive'>
            <AlertTitle>Không thể tải danh sách phòng ban</AlertTitle>
            <AlertDescription>
              {programError(departmentsQuery.error)}
              <Button
                variant='outline'
                size='sm'
                loading={departmentsQuery.isFetching}
                onClick={() => void departmentsQuery.refetch()}
              >
                Thử lại
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {programsQuery.isError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertTitle>Không thể tải danh sách chương trình</AlertTitle>
            <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
              <span>{programError(programsQuery.error)}</span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={() => void programsQuery.refetch()}
                loading={programsQuery.isFetching}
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
          <ProgramsTable
            programs={programs}
            total={total}
            loading={programsQuery.isLoading}
            pagination={pagination}
            onPaginationChange={setPagination}
            searchKeyword={searchKeyword}
            onSearchKeywordChange={setSearchKeyword}
            onSearchSubmit={() => {
              setAppliedSearch(searchKeyword.trim())
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            statusFilter={statusFilter}
            onStatusFilterChange={value => {
              setStatusFilter(value)
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            departmentFilter={departmentFilter}
            onDepartmentFilterChange={value => {
              setDepartmentFilter(value)
              setPagination(prev => ({ ...prev, pageIndex: 0 }))
            }}
            departments={departments}
            onResetFilters={handleResetFilters}
            onSelect={program => setSelectedProgramId(program.id)}
            onEdit={openEdit}
            onChangeStatus={handleChangeStatus}
            onDelete={setDeleting}
          />
        </div>
      </Main>

      <ProgramApplicantsSheet
        key={selectedProgramId ?? 'closed'}
        program={selectedProgram}
        applicants={selectedApplicants}
        open={selectedProgram !== null}
        onOpenChange={open => {
          if (!open) setSelectedProgramId(null)
        }}
        onUpdateStatus={handleUpdateApplicantStatus}
      />

      <ProgramFormDialog
        key={editing ? `edit-${editing.id}-${dialogOpen}` : `create-${dialogOpen}`}
        open={dialogOpen}
        onOpenChange={open => {
          setDialogOpen(open)
          if (!open) setEditing(null)
        }}
        program={editing}
        departments={departments}
        loadingDepartments={departmentsQuery.isLoading}
        onCreate={handleCreateSubmit}
        onUpdate={handleUpdateSubmit}
      />

      <ProgramUpdateConfirmDialog
        open={Boolean(statusChange)}
        onOpenChange={open => {
          if (!open && !updateMutation.isPending) setStatusChange(null)
        }}
        program={statusChange?.program ?? null}
        changes={statusChange ? { status: statusChange.nextStatus } : null}
        loading={updateMutation.isPending}
        onConfirm={handleConfirmStatusChange}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={open => {
          if (!open && !deleteMutation.isPending) setDeleting(null)
        }}
        destructive
        isLoading={deleteMutation.isPending}
        title='Xóa chương trình thực tập?'
        desc={
          deleting
            ? `Chương trình "${deleting.name}" (${deleting.code}) sẽ bị xóa vĩnh viễn khỏi hệ thống.`
            : ''
        }
        confirmText='Xóa chương trình'
        handleConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id)
        }}
      />
    </>
  )
}
