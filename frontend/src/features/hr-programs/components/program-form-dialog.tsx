import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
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
import {
  PROGRAM_STATUS_LABELS,
  extractProgramFieldErrors,
  programError,
  type CreateInternshipProgramInput,
  type CreateProgramStatus,
} from '../api'

type ProgramFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  departments: Department[]
  loadingDepartments: boolean
  onSubmit: (input: CreateInternshipProgramInput) => Promise<void>
}

type FormErrors = {
  code?: string
  name?: string
  departmentId?: string
  studentCapacity?: string
  startDate?: string
  endDate?: string
  form?: string
}

const CREATE_STATUS_OPTIONS: CreateProgramStatus[] = ['NHAP', 'TIEP_NHAN']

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
  departments,
  loadingDepartments,
  onSubmit,
}: ProgramFormDialogProps) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [departmentId, setDepartmentId] = useState<string>(
    departments[0] ? String(departments[0].id) : ''
  )
  const [studentCapacity, setStudentCapacity] = useState<string>('10')
  const [status, setStatus] = useState<CreateProgramStatus>('NHAP')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const effectiveDepartmentId =
    departmentId || (departments[0] ? String(departments[0].id) : '')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedCode = code.trim().toUpperCase()
    const trimmedName = name.trim()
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

    if (!Number.isInteger(depId) || depId < 1) {
      nextErrors.departmentId = 'Vui lòng chọn phòng ban.'
    }

    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      nextErrors.studentCapacity = 'Chỉ tiêu phải là số nguyên >= 1.'
    }

    if (!startDate) {
      nextErrors.startDate = 'Vui lòng chọn ngày bắt đầu.'
    } else if (startDate < today) {
      nextErrors.startDate = 'Ngày bắt đầu phải từ hôm nay trở đi.'
    }

    if (!endDate) {
      nextErrors.endDate = 'Vui lòng chọn ngày kết thúc.'
    } else if (startDate && endDate <= startDate) {
      nextErrors.endDate = 'Ngày kết thúc phải sau ngày bắt đầu.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await onSubmit({
        code: trimmedCode,
        name: trimmedName,
        departmentId: depId,
        studentCapacity: capacityNum,
        status,
        startDate,
        endDate,
        description: description.trim() || null,
      })
      onOpenChange(false)
    } catch (error) {
      const fieldErrors = extractProgramFieldErrors(error)
      setErrors({
        code: fieldErrors.code,
        name: fieldErrors.name,
        departmentId: fieldErrors.departmentId,
        studentCapacity: fieldErrors.studentCapacity,
        startDate: fieldErrors.startDate,
        endDate: fieldErrors.endDate,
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Tạo chương trình mới</DialogTitle>
          <DialogDescription>
            Thiết lập thông tin, phòng ban, chỉ tiêu và thời gian thực tập.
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
              {errors.code && (
                <p className='text-xs text-destructive'>{errors.code}</p>
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-capacity'>
                Chỉ tiêu (TTS) <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-capacity'
                type='number'
                min={1}
                value={studentCapacity}
                aria-invalid={Boolean(errors.studentCapacity)}
                onChange={e => {
                  setStudentCapacity(e.target.value)
                  if (errors.studentCapacity)
                    setErrors(prev => ({ ...prev, studentCapacity: undefined }))
                }}
              />
              {errors.studentCapacity && (
                <p className='text-xs text-destructive'>
                  {errors.studentCapacity}
                </p>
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
            {errors.name && (
              <p className='text-xs text-destructive'>{errors.name}</p>
            )}
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='program-department'>
                Phòng ban <span className='text-destructive'>*</span>
              </Label>
              <Select
                value={effectiveDepartmentId}
                disabled={loadingDepartments || departments.length === 0}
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
              {errors.departmentId && (
                <p className='text-xs text-destructive'>
                  {errors.departmentId}
                </p>
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-status'>Trạng thái</Label>
              <Select
                value={status}
                onValueChange={val => setStatus(val as CreateProgramStatus)}
              >
                <SelectTrigger id='program-status' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CREATE_STATUS_OPTIONS.map(item => (
                    <SelectItem key={item} value={item}>
                      {PROGRAM_STATUS_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              {errors.startDate && (
                <p className='text-xs text-destructive'>{errors.startDate}</p>
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-end-date'>
                Ngày kết thúc <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='program-end-date'
                type='date'
                value={endDate}
                aria-invalid={Boolean(errors.endDate)}
                onChange={e => {
                  setEndDate(e.target.value)
                  if (errors.endDate)
                    setErrors(prev => ({ ...prev, endDate: undefined }))
                }}
              />
              {errors.endDate && (
                <p className='text-xs text-destructive'>{errors.endDate}</p>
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
              loadingText='Đang tạo...'
              disabled={loadingDepartments || departments.length === 0}
              className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
            >
              Tạo chương trình
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
