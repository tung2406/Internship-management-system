import { AlertTriangle } from 'lucide-react'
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
import {
  PROGRAM_STATUS_LABELS,
  type InternshipProgramItem,
  type UpdateInternshipProgramInput,
} from '../api'

type ProgramUpdateConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  program: InternshipProgramItem | null
  changes: UpdateInternshipProgramInput | null
  loading?: boolean
  onConfirm: () => void | Promise<void>
}

export function ProgramUpdateConfirmDialog({
  open,
  onOpenChange,
  program,
  changes,
  loading = false,
  onConfirm,
}: ProgramUpdateConfirmDialogProps) {
  const isLockingStatus =
    changes?.status === 'DA_KET_THUC' || changes?.status === 'HUY'

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        if (!nextOpen && loading) return
        onOpenChange(nextOpen)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Xác nhận thay đổi chương trình</DialogTitle>
          <DialogDescription>
            {program
              ? `Bạn có chắc chắn muốn lưu các thay đổi cho "${program.name}" (${program.code})?`
              : 'Bạn có chắc chắn muốn lưu các thay đổi này?'}
          </DialogDescription>
        </DialogHeader>

        {isLockingStatus && (
          <Alert variant='destructive'>
            <AlertTriangle className='size-4' />
            <AlertDescription>
              Sau khi chuyển sang{' '}
              <strong>
                {changes?.status ? PROGRAM_STATUS_LABELS[changes.status] : ''}
              </strong>
              , chương trình sẽ bị khóa và không thể chỉnh sửa lại.
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter className='gap-2 pt-2'>
          <Button
            type='button'
            variant='outline'
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            type='button'
            loading={loading}
            loadingText='Đang lưu...'
            onClick={() => void onConfirm()}
            className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            Xác nhận thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
