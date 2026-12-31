import { useState } from 'react'
import {
  Check,
  Eye,
  FileText,
  GraduationCap,
  Mail,
  RotateCcw,
  Users,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  PROGRAM_STATUS_BADGE_CLASS,
  PROGRAM_STATUS_LABELS,
  type InternshipProgramItem,
} from '../api'
import {
  APPLICANT_STATUS_BADGE_CLASS,
  APPLICANT_STATUS_LABELS,
  type ApplicantStatus,
  type ProgramApplicant,
} from '../data/mock-programs'

type FilterTab = 'ALL' | ApplicantStatus

type ProgramApplicantsSheetProps = {
  program: InternshipProgramItem | null
  applicants: ProgramApplicant[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdateStatus: (applicant: ProgramApplicant, nextStatus: ApplicantStatus) => void
}

export function ProgramApplicantsSheet({
  program,
  applicants,
  open,
  onOpenChange,
  onUpdateStatus,
}: ProgramApplicantsSheetProps) {
  const [tab, setTab] = useState<FilterTab>('ALL')
  const [previewApplicant, setPreviewApplicant] =
    useState<ProgramApplicant | null>(null)

  const pendingCount = applicants.filter(a => a.status === 'CHO_DUYET').length
  const approvedCount = applicants.filter(a => a.status === 'DA_DUYET').length
  const rejectedCount = applicants.filter(a => a.status === 'TU_CHOI').length

  const filtered =
    tab === 'ALL' ? applicants : applicants.filter(a => a.status === tab)

  const isFull = program
    ? program.enrolledCount >= program.studentCapacity
    : false

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex w-full flex-col gap-4 overflow-y-auto p-6 sm:max-w-xl'>
        {program && (
          <>
            <SheetHeader className='space-y-2 p-0 text-start'>
              <div className='flex flex-wrap items-center gap-2 pe-6'>
                <span className='text-xs font-semibold tabular-nums text-brand-strong'>
                  {program.code}
                </span>
                <Badge
                  variant='outline'
                  className={PROGRAM_STATUS_BADGE_CLASS[program.status]}
                >
                  {PROGRAM_STATUS_LABELS[program.status]}
                </Badge>
              </div>
              <SheetTitle className='text-lg'>{program.name}</SheetTitle>
              <SheetDescription className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
                <span>{program.departmentName}</span>
                <span className='inline-flex items-center gap-1 tabular-nums'>
                  <Users className='size-3.5 text-brand-strong' />
                  Chỉ tiêu: {program.enrolledCount}/{program.studentCapacity}
                </span>
                {isFull && (
                  <span className='font-medium text-destructive'>
                    Đã đủ chỉ tiêu
                  </span>
                )}
              </SheetDescription>
            </SheetHeader>

            <p className='rounded-md bg-muted p-3 text-sm'>
              Danh sách bên dưới là dữ liệu mẫu. Thao tác duyệt hoặc từ chối
              chỉ để xem thử và không thay đổi hồ sơ thực tế.
            </p>

            <Tabs
              value={tab}
              onValueChange={val => setTab(val as FilterTab)}
              className='w-full'
            >
              <TabsList className='grid w-full grid-cols-4'>
                <TabsTrigger value='ALL' className='text-xs'>
                  Tất cả ({applicants.length})
                </TabsTrigger>
                <TabsTrigger value='CHO_DUYET' className='text-xs'>
                  Chờ ({pendingCount})
                </TabsTrigger>
                <TabsTrigger value='DA_DUYET' className='text-xs'>
                  Duyệt ({approvedCount})
                </TabsTrigger>
                <TabsTrigger value='TU_CHOI' className='text-xs'>
                  Từ chối ({rejectedCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className='flex-1 space-y-3'>
              {filtered.length > 0 ? (
                filtered.map(applicant => (
                  <div
                    key={applicant.id}
                    className='space-y-3 rounded-lg border bg-card p-4'
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0 space-y-1'>
                        <p className='truncate text-sm font-semibold text-foreground'>
                          {applicant.fullName}
                        </p>
                        <p className='flex items-center gap-1.5 truncate text-xs text-muted-foreground'>
                          <Mail className='size-3.5 shrink-0' />
                          {applicant.email}
                        </p>
                        <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                          <GraduationCap className='size-3.5 shrink-0 text-brand-strong' />
                          <span>
                            {applicant.university} • {applicant.major} (
                            {applicant.studentId})
                          </span>
                        </p>
                      </div>
                      <Badge
                        variant='outline'
                        className={
                          APPLICANT_STATUS_BADGE_CLASS[applicant.status]
                        }
                      >
                        {APPLICANT_STATUS_LABELS[applicant.status]}
                      </Badge>
                    </div>

                    <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
                      <span className='text-xs text-muted-foreground'>
                        Ngày đăng ký: {applicant.appliedAt}
                      </span>

                      <div className='flex flex-wrap items-center gap-2'>
                        <Button
                          size='sm'
                          variant='outline'
                          className='gap-1'
                          onClick={() => setPreviewApplicant(applicant)}
                        >
                          <Eye className='size-3.5' />
                          Xem hồ sơ
                        </Button>
                        {applicant.status === 'CHO_DUYET' ? (
                          <>
                            <Button
                              size='sm'
                              variant='destructive'
                              className='gap-1'
                              onClick={() => onUpdateStatus(applicant, 'TU_CHOI')}
                            >
                              <X className='size-3.5' />
                              Từ chối
                            </Button>
                            <Button
                              size='sm'
                              disabled={isFull}
                              title={
                                isFull
                                  ? 'Chương trình đã đủ chỉ tiêu sinh viên'
                                  : undefined
                              }
                              className='gap-1 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
                              onClick={() => onUpdateStatus(applicant, 'DA_DUYET')}
                            >
                              <Check className='size-3.5' />
                              Duyệt
                            </Button>
                          </>
                        ) : (
                          <Button
                            size='sm'
                            variant='outline'
                            className='gap-1'
                            onClick={() => onUpdateStatus(applicant, 'CHO_DUYET')}
                          >
                            <RotateCcw className='size-3.5' />
                            Chuyển về chờ duyệt
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className='rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground'>
                  {applicants.length === 0
                    ? 'Chưa có thực tập sinh nào đăng ký chương trình này.'
                    : 'Không có hồ sơ nào trong mục này.'}
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>

      {/* Quick profile preview dialog so HR can inspect & approve/reject right here */}
      <Dialog
        open={previewApplicant !== null}
        onOpenChange={nextOpen => {
          if (!nextOpen) setPreviewApplicant(null)
        }}
      >
        <DialogContent className='sm:max-w-lg'>
          {previewApplicant && (
            <>
              <DialogHeader>
                <div className='flex items-center justify-between gap-2 pe-6'>
                  <DialogTitle>{previewApplicant.fullName}</DialogTitle>
                  <Badge
                    variant='outline'
                    className={
                      APPLICANT_STATUS_BADGE_CLASS[previewApplicant.status]
                    }
                  >
                    {APPLICANT_STATUS_LABELS[previewApplicant.status]}
                  </Badge>
                </div>
                <DialogDescription>
                  Hồ sơ đăng ký • {program?.code}
                </DialogDescription>
              </DialogHeader>

              <div className='space-y-4 text-sm'>
                <div className='grid gap-3 sm:grid-cols-2'>
                  <div>
                    <p className='text-xs text-muted-foreground'>Email</p>
                    <p className='mt-1 font-medium text-foreground'>
                      {previewApplicant.email}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>
                      Mã sinh viên
                    </p>
                    <p className='mt-1 font-medium tabular-nums text-foreground'>
                      {previewApplicant.studentId}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>Trường</p>
                    <p className='mt-1 font-medium text-foreground'>
                      {previewApplicant.university}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>Ngành học</p>
                    <p className='mt-1 font-medium text-foreground'>
                      {previewApplicant.major}
                    </p>
                  </div>
                  <div>
                    <p className='text-xs text-muted-foreground'>
                      Ngày đăng ký
                    </p>
                    <p className='mt-1 font-medium tabular-nums text-foreground'>
                      {previewApplicant.appliedAt}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className='flex items-center justify-between rounded-lg border bg-muted/30 p-3'>
                  <div className='flex items-center gap-2 text-xs'>
                    <FileText className='size-4 text-brand-strong' />
                    <span className='font-medium text-foreground'>
                      CV_{previewApplicant.studentId}.pdf
                    </span>
                  </div>
                  <span className='text-xs text-muted-foreground'>
                    Bản xem nhanh (dữ liệu mẫu)
                  </span>
                </div>
              </div>

              <DialogFooter className='gap-2 pt-2'>
                {previewApplicant.status === 'CHO_DUYET' ? (
                  <>
                    <Button
                      variant='destructive'
                      className='gap-1'
                      onClick={() => {
                        onUpdateStatus(previewApplicant, 'TU_CHOI')
                        setPreviewApplicant(null)
                      }}
                    >
                      <X className='size-4' />
                      Từ chối
                    </Button>
                    <Button
                      disabled={isFull}
                      title={
                        isFull
                          ? 'Chương trình đã đủ chỉ tiêu sinh viên'
                          : undefined
                      }
                      className='gap-1 bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
                      onClick={() => {
                        onUpdateStatus(previewApplicant, 'DA_DUYET')
                        setPreviewApplicant(null)
                      }}
                    >
                      <Check className='size-4' />
                      Duyệt hồ sơ
                    </Button>
                  </>
                ) : (
                  <Button
                    variant='outline'
                    className='gap-1'
                    onClick={() => {
                      onUpdateStatus(previewApplicant, 'CHO_DUYET')
                      setPreviewApplicant(null)
                    }}
                  >
                    <RotateCcw className='size-4' />
                    Chuyển về chờ duyệt
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Sheet>
  )
}
