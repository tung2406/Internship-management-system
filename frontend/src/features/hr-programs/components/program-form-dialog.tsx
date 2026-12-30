import { useState } from 'react'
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
import {
  DEPARTMENT_OPTIONS,
  PROGRAM_STATUS_LABELS,
  type InternshipProgramItem,
  type ProgramStatus,
} from '../data/mock-programs'

type ProgramFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  program: InternshipProgramItem | null
  existingCodes: string[]
  onSave: (data: Omit<InternshipProgramItem, 'id' | 'enrolledCount'>, editingId: number | null) => void
}

type FormErrors = {
  code?: string
  name?: string
  studentCapacity?: string
  endDate?: string
}

export function ProgramFormDialog({
  open,
  onOpenChange,
  program,
  existingCodes,
  onSave,
}: ProgramFormDialogProps) {
  const isEditing = Boolean(program)
  const [code, setCode] = useState(program?.code ?? '')
  const [name, setName] = useState(program?.name ?? '')
  const [departmentId, setDepartmentId] = useState<string>(
    String(program?.departmentId ?? DEPARTMENT_OPTIONS[0].id)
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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmedCode = code.trim().toUpperCase()
    const trimmedName = name.trim()
    const capacityNum = Number(studentCapacity)
    const nextErrors: FormErrors = {}

    if (!trimmedCode) {
      nextErrors.code = 'Mã chương trình không được để trống.'
    } else if (trimmedCode.length > 20) {
      nextErrors.code = 'Mã chương trình tối đa 20 ký tự.'
    } else if (
      (!isEditing || trimmedCode !== program?.code.toUpperCase()) &&
      existingCodes.includes(trimmedCode)
    ) {
      nextErrors.code = 'Mã chương trình đã tồn tại.'
    }

    if (!trimmedName) {
      nextErrors.name = 'Tên chương trình không được để trống.'
    } else if (trimmedName.length > 200) {
      nextErrors.name = 'Tên chương trình tối đa 200 ký tự.'
    }

    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      nextErrors.studentCapacity = 'Chỉ tiêu phải là số nguyên >= 1.'
    }

    if (startDate && endDate && endDate < startDate) {
      nextErrors.endDate = 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const dep =
      DEPARTMENT_OPTIONS.find(d => d.id === Number(departmentId)) ??
      DEPARTMENT_OPTIONS[0]

    setErrors({})
    setSubmitting(true)

    // shortcut: cập nhật local state; nối POST /internship-programs khi backend bổ sung GET/PATCH/DELETE
    window.setTimeout(() => {
      onSave(
        {
          code: trimmedCode,
          name: trimmedName,
          departmentId: dep.id,
          departmentName: dep.name,
          studentCapacity: capacityNum,
          description: description.trim() || null,
          status,
          startDate: startDate || null,
          endDate: endDate || null,
        },
        program?.id ?? null
      )
      setSubmitting(false)
      onOpenChange(false)
    }, 300)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Chỉnh sửa chương trình' : 'Tạo chương trình mới'}
          </DialogTitle>
          <DialogDescription>
            Thiết lập thông tin, phòng ban, chỉ tiêu và thời gian thực tập.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className='space-y-4'>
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
              <Label htmlFor='program-department'>Phòng ban</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger id='program-department' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_OPTIONS.map(dep => (
                    <SelectItem key={dep.id} value={String(dep.id)}>
                      {dep.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-status'>Trạng thái</Label>
              <Select
                value={status}
                onValueChange={val => setStatus(val as ProgramStatus)}
              >
                <SelectTrigger id='program-status' className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PROGRAM_STATUS_LABELS) as ProgramStatus[]).map(
                    item => (
                      <SelectItem key={item} value={item}>
                        {PROGRAM_STATUS_LABELS[item]}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='program-start-date'>Ngày bắt đầu</Label>
              <Input
                id='program-start-date'
                type='date'
                value={startDate}
                onChange={e => {
                  setStartDate(e.target.value)
                  if (errors.endDate)
                    setErrors(prev => ({ ...prev, endDate: undefined }))
                }}
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='program-end-date'>Ngày kết thúc</Label>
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
              loadingText='Đang lưu...'
              className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
            >
              {isEditing ? 'Lưu thay đổi' : 'Tạo chương trình'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
