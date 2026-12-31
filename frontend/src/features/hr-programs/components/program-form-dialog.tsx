import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Department } from '@/features/departments/api'
import { isServerOrNetworkError } from '@/lib/handle-server-error'
import {
  PROGRAM_STATUS_LABELS,
  PROGRAM_STATUS_TRANSITIONS,
  extractProgramFieldErrors,
  isProgramLockedAfterStart,
  programError,
  type CreateInternshipProgramInput,
  type CreateProgramStatus,
  type InternshipProgramItem,
  type ProgramStatus,
  type UpdateInternshipProgramInput,
} from '../api'
import { ProgramUpdateConfirmDialog } from './program-update-confirm-dialog'

type ProgramFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  program?: InternshipProgramItem | null
  departments: Department[]
  loadingDepartments: boolean
  onCreate: (input: CreateInternshipProgramInput) => Promise<void>
  onUpdate: (id: number, input: UpdateInternshipProgramInput) => Promise<void>
}

type FormErrors = {
  code?: string
  name?: string
  departmentId?: string
  studentCapacity?: string
  startDate?: string
  endDate?: string
  status?: string
  form?: string
}

const CREATE_STATUS_OPTIONS: CreateProgramStatus[] = ['NHAP', 'TIEP_NHAN']

function formatDateVN(value: string | null | undefined): string {
  if (!value) return 'Chưa đặt'
  const parts = value.split('-')
  if (parts.length !== 3) return value
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

function getVietnamToday(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(new Date())
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find(part => part.type === type)?.value ?? ''
  return `${read('year')}-${read('month')}-${read('day')}`
}

export function ProgramFormDialog({
  open,
  onOpenChange,
  program = null,
  departments,
  loadingDepartments,
  onCreate,
  onUpdate,
}: ProgramFormDialogProps) {
  const isEditing = Boolean(program)
  const lockedAfterStart = program
    ? isProgramLockedAfterStart(program.status)
    : false

  const statusOptions: ProgramStatus[] = program
    ? [program.status, ...PROGRAM_STATUS_TRANSITIONS[program.status]]
    : CREATE_STATUS_OPTIONS

  const [code, setCode] = useState(program?.code ?? '')
  const [name, setName] = useState(program?.name ?? '')
  const [departmentId, setDepartmentId] = useState<string>(
    program
      ? String(program.departmentId)
      : departments[0]
        ? String(departments[0].id)
        : ''
  )
  const [studentCapacity, setStudentCapacity] = useState<string>(
    String(program?.studentCapacity ?? 10)
  )
  const [status, setStatus] = useState<ProgramStatus>(program?.status ?? 'NHAP')
  const [startDate, setStartDate] = useState(program?.startDate ?? '')
  const [endDate, setEndDate] = useState(program?.endDate ?? '')
  const [description, setDescription] = useState(program?.description ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [pendingUpdate, setPendingUpdate] =
    useState<UpdateInternshipProgramInput | null>(null)

  const effectiveDepartmentId =
    departmentId || (departments[0] ? String(departments[0].id) : '')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedCode = code.trim().toUpperCase()
    const trimmedName = name.trim()
    const trimmedDesc = description.trim() || null
    const depId = Number(effectiveDepartmentId)
    const capacityNum = Number(studentCapacity)
    const today = getVietnamToday()
    const nextErrors: FormErrors = {}

    if (!trimmedCode) {
      nextErrors.code = 'Mã chương trình không được để trống.'
    } else if (trimmedCode.length > 20) {
      nextErrors.code = 'Mã chương trình tối đa 20 ký tự.'
    }

    if (!trimmedName) {
      nextErrors.name = 'Tên chương trình không được để trống.'
    } else if (trimmedName.length > 200) {
      nextErrors.name = 'Tên chương trình tối đa 200 ký tự.'
    }

    if (!lockedAfterStart) {
      if (!Number.isInteger(depId) || depId < 1) {
        nextErrors.departmentId = 'Vui lòng chọn phòng ban.'
      }

      if (!Number.isInteger(capacityNum) || capacityNum < 1) {
        nextErrors.studentCapacity = 'Chỉ tiêu phải là số nguyên >= 1.'
      } else if (capacityNum > 4294967295) {
        nextErrors.studentCapacity = 'Chỉ tiêu không được vượt quá 4294967295.'
      } else if (program && capacityNum < program.enrolledCount) {
        nextErrors.studentCapacity = `Chỉ tiêu không được nhỏ hơn số TTS đã duyệt (${program.enrolledCount}).`
      }

      if (!startDate) {
        nextErrors.startDate = 'Vui lòng chọn ngày bắt đầu.'
      } else if (
        (!program || startDate !== program.startDate) &&
        startDate < today
      ) {
        nextErrors.startDate = 'Ngày bắt đầu phải từ hôm nay trở đi.'
      }

      if (!endDate) {
        nextErrors.endDate = 'Vui lòng chọn ngày kết thúc.'
      } else if (startDate && endDate <= startDate) {
        nextErrors.endDate = 'Ngày kết thúc phải sau ngày bắt đầu.'
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      if (program) {
        const changes: UpdateInternshipProgramInput = {}
        if (trimmedCode !== program.code) changes.code = trimmedCode
        if (trimmedName !== program.name) changes.name = trimmedName
        if (trimmedDesc !== (program.description ?? null)) {
          changes.description = trimmedDesc
        }
        if (status !== program.status) changes.status = status
        if (!lockedAfterStart) {
          if (depId !== program.departmentId) changes.departmentId = depId
          if (capacityNum !== program.studentCapacity) {
            changes.studentCapacity = capacityNum
          }
          if (startDate !== program.startDate) changes.startDate = startDate
          if (endDate !== program.endDate) changes.endDate = endDate
        }
        if (Object.keys(changes).length === 0) {
          onOpenChange(false)
          return
        }
        setSubmitting(false)
        setPendingUpdate(changes)
        return
      } else {
        await onCreate({
          code: trimmedCode,
          name: trimmedName,
          departmentId: depId,
          studentCapacity: capacityNum,
          status: status as CreateProgramStatus,
          startDate,
          endDate,
          description: trimmedDesc,
        })
      }
      onOpenChange(false)
    } catch (error) {
      if (isServerOrNetworkError(error)) {
        toast.error(programError(error))
        return
      }
      const fieldErrors = extractProgramFieldErrors(error)
      setErrors({
        code: fieldErrors.code,
        name: fieldErrors.name,
        departmentId: fieldErrors.departmentId,
        studentCapacity: fieldErrors.studentCapacity,
        startDate: fieldErrors.startDate,
        endDate: fieldErrors.endDate,
        status: fieldErrors.status,
        form:
          Object.keys(fieldErrors).length === 0
            ? programError(error)
            : undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmUpdate = async () => {
    if (!program || !pendingUpdate) return
    setSubmitting(true)
    try {
      await onUpdate(program.id, pendingUpdate)
      setPendingUpdate(null)
      onOpenChange(false)
    } catch (error) {
      setPendingUpdate(null)
      if (isServerOrNetworkError(error)) {
        toast.error(programError(error))
        return
      }
      const fieldErrors = extractProgramFieldErrors(error)
      setErrors({
        code: fieldErrors.code,
        name: fieldErrors.name,
        departmentId: fieldErrors.departmentId,
        studentCapacity: fieldErrors.studentCapacity,
        startDate: fieldErrors.startDate,
        endDate: fieldErrors.endDate,
        status: fieldErrors.status,
        form:
          Object.keys(fieldErrors).length === 0
            ? programError(error)
            : undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa chương trình' : 'Tạo chương trình mới'}
          </DialogTitle>
          <DialogDescription>
            {lockedAfterStart
              ? 'Chương trình đã bắt đầu — phòng ban, chỉ tiêu và thời gian đã được khóa.'
              : 'Thiết lập thông tin, phòng ban, chỉ tiêu và thời gian thực tập.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={e => void handleSubmit(e)} className='space-y-4'>
          {errors.form && (
            <Alert variant='destructive'>
              <AlertCircle className='size-4' />
              <AlertDescription>{errors.form}</AlertDescription>
            </Alert>
          )}

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='program-code'>
                Mã chương trình <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-code'
                placeholder='CT-FE-27Q1'
                maxLength={20}
                value={code}
                aria-invalid={Boolean(errors.code)}
                onChange={e => {
                  setCode(e.target.value)
                  if (errors.code)
                    setErrors(prev => ({ ...prev, code: undefined }))
                }}
              />
              {errors.code ? (
                <p className='text-xs text-destructive'>{errors.code}</p>
              ) : (
                program &&
                code.trim().toUpperCase() !== program.code && (
                  <p className='text-xs text-destructive'>
                    Gốc: {program.code}
                  </p>
                )
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-capacity'>
                Chỉ tiêu (TTS) <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-capacity'
                type='number'
                min={program ? Math.max(1, program.enrolledCount) : 1}
                disabled={lockedAfterStart}
                value={studentCapacity}
                aria-invalid={Boolean(errors.studentCapacity)}
                onChange={e => {
                  setStudentCapacity(e.target.value)
                  if (errors.studentCapacity)
                    setErrors(prev => ({ ...prev, studentCapacity: undefined }))
                }}
              />
              {errors.studentCapacity ? (
                <p className='text-xs text-destructive'>
                  {errors.studentCapacity}
                </p>
              ) : (
                program &&
                Number(studentCapacity) !== program.studentCapacity && (
                  <p className='text-xs text-destructive'>
                    Gốc: {program.studentCapacity}
                  </p>
                )
              )}
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='program-name'>
              Tên chương trình <span className='text-destructive'>*</span>
            </Label>
            <Input
              id='program-name'
              placeholder='Thực tập Frontend Engineering Q1/2027'
              maxLength={200}
              value={name}
              aria-invalid={Boolean(errors.name)}
              onChange={e => {
                setName(e.target.value)
                if (errors.name)
                  setErrors(prev => ({ ...prev, name: undefined }))
              }}
            />
            {errors.name ? (
              <p className='text-xs text-destructive'>{errors.name}</p>
            ) : (
              program &&
              name.trim() !== program.name && (
                <p className='text-xs text-destructive'>Gốc: {program.name}</p>
              )
            )}
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='program-department'>
                Phòng ban <span className='text-destructive'>*</span>
              </Label>
              <Select
                value={effectiveDepartmentId}
                disabled={
                  lockedAfterStart ||
                  loadingDepartments ||
                  departments.length === 0
                }
                onValueChange={val => {
                  setDepartmentId(val)
                  if (errors.departmentId)
                    setErrors(prev => ({ ...prev, departmentId: undefined }))
                }}
              >
                <SelectTrigger
                  id='program-department'
                  className='w-full'
                  aria-invalid={Boolean(errors.departmentId)}
                >
                  <SelectValue
                    placeholder={
                      loadingDepartments
                        ? 'Đang tải phòng ban...'
                        : 'Chưa có phòng ban'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {departments.map(dep => (
                    <SelectItem key={dep.id} value={String(dep.id)}>
                      {dep.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.departmentId ? (
                <p className='text-xs text-destructive'>
                  {errors.departmentId}
                </p>
              ) : (
                program &&
                Number(effectiveDepartmentId) !== program.departmentId && (
                  <p className='text-xs text-destructive'>
                    Gốc: {program.departmentName}
                  </p>
                )
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-status'>Trạng thái</Label>
              <Select
                value={status}
                onValueChange={val => {
                  setStatus(val as ProgramStatus)
                  if (errors.status)
                    setErrors(prev => ({ ...prev, status: undefined }))
                }}
              >
                <SelectTrigger
                  id='program-status'
                  className='w-full'
                  aria-invalid={Boolean(errors.status)}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(item => (
                    <SelectItem key={item} value={item}>
                      {PROGRAM_STATUS_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.status ? (
                <p className='text-xs text-destructive'>{errors.status}</p>
              ) : (
                program &&
                status !== program.status && (
                  <p className='text-xs text-destructive'>
                    Gốc: {PROGRAM_STATUS_LABELS[program.status]}
                  </p>
                )
              )}
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='program-start-date'>
                Ngày bắt đầu <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-start-date'
                type='date'
                disabled={lockedAfterStart}
                value={startDate}
                aria-invalid={Boolean(errors.startDate)}
                onChange={e => {
                  setStartDate(e.target.value)
                  if (errors.startDate || errors.endDate)
                    setErrors(prev => ({
                      ...prev,
                      startDate: undefined,
                      endDate: undefined,
                    }))
                }}
              />
              {errors.startDate ? (
                <p className='text-xs text-destructive'>{errors.startDate}</p>
              ) : (
                program &&
                startDate !== (program.startDate ?? '') && (
                  <p className='text-xs text-destructive'>
                    Gốc: {formatDateVN(program.startDate)}
                  </p>
                )
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-end-date'>
                Ngày kết thúc <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-end-date'
                type='date'
                disabled={lockedAfterStart}
                value={endDate}
                aria-invalid={Boolean(errors.endDate)}
                onChange={e => {
                  setEndDate(e.target.value)
                  if (errors.endDate)
                    setErrors(prev => ({ ...prev, endDate: undefined }))
                }}
              />
              {errors.endDate ? (
                <p className='text-xs text-destructive'>{errors.endDate}</p>
              ) : (
                program &&
                endDate !== (program.endDate ?? '') && (
                  <p className='text-xs text-destructive'>
                    Gốc: {formatDateVN(program.endDate)}
                  </p>
                )
              )}
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='program-description'>Mô tả ngắn</Label>
            <Textarea
              id='program-description'
              rows={3}
              maxLength={500}
              placeholder='Tóm tắt mục tiêu, kỹ năng hoặc yêu cầu đầu vào...'
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
            {program &&
              (description.trim() || null) !== (program.description ?? null) && (
                <p className='text-xs text-destructive'>
                  Gốc: {program.description || 'Để trống'}
                </p>
              )}
          </div>

          <DialogFooter className='gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button
              type='submit'
              loading={submitting}
              loadingText='Đang lưu...'
              disabled={
                !lockedAfterStart &&
                (loadingDepartments || departments.length === 0)
              }
              className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
            >
              {isEditing ? 'Lưu thay đổi' : 'Tạo chương trình'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <ProgramUpdateConfirmDialog
      open={Boolean(pendingUpdate)}
      onOpenChange={nextOpen => {
        if (!nextOpen) setPendingUpdate(null)
      }}
      program={program}
      changes={pendingUpdate}
      loading={submitting}
      onConfirm={handleConfirmUpdate}
    />
  </>
  )
}
