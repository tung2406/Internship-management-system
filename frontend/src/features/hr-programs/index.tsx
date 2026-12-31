import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Button } from '@/components/ui/button'
import { ProgramApplicantsSheet } from './components/program-applicants-sheet'
import { ProgramFormDialog } from './components/program-form-dialog'
import { ProgramsTable } from './components/programs-table'
import {
  APPLICANT_STATUS_LABELS,
  INITIAL_APPLICANTS,
  INITIAL_PROGRAMS,
  PROGRAM_STATUS_LABELS,
  type ApplicantStatus,
  type InternshipProgramItem,
  type ProgramApplicant,
  type ProgramStatus,
} from './data/mock-programs'

export function HrProgramsPage() {
  const { create: shouldOpenCreate } = useSearch({ from: '/hr/programs' })
  const navigate = useNavigate({ from: '/hr/programs' })
  const [programs, setPrograms] =
    useState<InternshipProgramItem[]>(INITIAL_PROGRAMS)
  const [applicants, setApplicants] =
    useState<ProgramApplicant[]>(INITIAL_APPLICANTS)
  const [dialogOpen, setDialogOpen] = useState(Boolean(shouldOpenCreate))
  const [editing, setEditing] = useState<InternshipProgramItem | null>(null)
  const [deleting, setDeleting] = useState<InternshipProgramItem | null>(null)
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(
    null
  )

  useEffect(() => {
    if (shouldOpenCreate) {
      void navigate({ search: {}, replace: true })
    }
  }, [shouldOpenCreate, navigate])

  const existingCodes = useMemo(
    () => programs.map(p => p.code.toUpperCase()),
    [programs]
  )

  const pendingCountByProgram = useMemo(() => {
    const counts: Record<number, number> = {}
    for (const applicant of applicants) {
      if (applicant.status === 'CHO_DUYET') {
        counts[applicant.programId] = (counts[applicant.programId] ?? 0) + 1
      }
    }
    return counts
  }, [applicants])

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

  const handleSave = (
    data: Omit<InternshipProgramItem, 'id' | 'enrolledCount'>,
    editingId: number | null
  ) => {
    if (editingId !== null) {
      setPrograms(prev =>
        prev.map(item => (item.id === editingId ? { ...item, ...data } : item))
      )
      toast.success(`Đã cập nhật chương trình ${data.code}.`)
    } else {
      const nextId = Math.max(0, ...programs.map(p => p.id)) + 1
      setPrograms(prev => [
        { id: nextId, enrolledCount: 0, ...data },
        ...prev,
      ])
      toast.success(`Đã tạo chương trình ${data.code}.`)
    }
  }

  const handleChangeStatus = (
    program: InternshipProgramItem,
    nextStatus: ProgramStatus
  ) => {
    setPrograms(prev =>
      prev.map(item =>
        item.id === program.id ? { ...item, status: nextStatus } : item
      )
    )
    toast.success(
      `Đã chuyển ${program.code} sang "${PROGRAM_STATUS_LABELS[nextStatus]}".`
    )
  }

  const handleUpdateApplicantStatus = (
    applicant: ProgramApplicant,
    nextStatus: ApplicantStatus
  ) => {
    const prevStatus = applicant.status
    if (prevStatus === nextStatus) return

    // shortcut: cập nhật trực tiếp local state; khi nối API duyệt hồ sơ sẽ đồng bộ chung với trang /hr/review-profiles
    setApplicants(prev =>
      prev.map(a => (a.id === applicant.id ? { ...a, status: nextStatus } : a))
    )

    if (nextStatus === 'DA_DUYET' && prevStatus !== 'DA_DUYET') {
      setPrograms(prev =>
        prev.map(p =>
          p.id === applicant.programId
            ? { ...p, enrolledCount: p.enrolledCount + 1 }
            : p
        )
      )
    } else if (prevStatus === 'DA_DUYET' && nextStatus !== 'DA_DUYET') {
      setPrograms(prev =>
        prev.map(p =>
          p.id === applicant.programId
            ? { ...p, enrolledCount: Math.max(0, p.enrolledCount - 1) }
            : p
        )
      )
    }

    toast.success(
      `${applicant.fullName}: ${APPLICANT_STATUS_LABELS[nextStatus]}.`
    )
  }

  const handleConfirmDelete = () => {
    if (!deleting) return
    setPrograms(prev => prev.filter(item => item.id !== deleting.id))
    setApplicants(prev => prev.filter(a => a.programId !== deleting.id))
    if (selectedProgramId === deleting.id) {
      setSelectedProgramId(null)
    }
    toast.success(`Đã xóa chương trình ${deleting.code}.`)
    setDeleting(null)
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
              Bấm vào một chương trình để xem và duyệt nhanh danh sách thực tập
              sinh đăng ký.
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

        <div
          className='animate-stagger-in'
          style={{ '--stagger': 1 } as React.CSSProperties}
        >
          <ProgramsTable
            programs={programs}
            pendingCountByProgram={pendingCountByProgram}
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
        onOpenChange={setDialogOpen}
        program={editing}
        existingCodes={existingCodes}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={open => {
          if (!open) setDeleting(null)
        }}
        destructive
        title='Xóa chương trình thực tập?'
        desc={
          deleting
            ? `Chương trình "${deleting.name}" (${deleting.code}) sẽ bị xóa khỏi danh sách.`
            : ''
        }
        confirmText='Xóa chương trình'
        handleConfirm={handleConfirmDelete}
      />
    </>
  )
}
