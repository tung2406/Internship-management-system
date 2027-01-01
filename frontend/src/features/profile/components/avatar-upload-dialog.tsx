import { useRef, useState } from 'react'
import { Camera, ImageUp, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import { cn } from '@/lib/utils'
import { useUploadMyAvatar, type ProfileResponse } from '../api'
import {
  avatarAccept,
  avatarFileSchema,
  validAvatarDimensions,
} from '../avatar-validation'
import { BlobImage } from './my-avatar'

export function AvatarUploadDialog({ profile }: { profile: ProfileResponse }) {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState<File>()
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const upload = useUploadMyAvatar(profile.accountNo)
  const label = profile.hasAvatar ? 'Đổi ảnh đại diện' : 'Tải ảnh đại diện'

  function resetSelection(message = '') {
    setFile(undefined)
    setReady(false)
    setError(message)
    setDragging(false)
  }

  function selectFiles(files: FileList | null) {
    if (!files?.length || upload.isPending) return
    if (files.length !== 1) return resetSelection('Vui lòng chỉ chọn một ảnh.')
    const result = avatarFileSchema.safeParse(files[0])
    if (!result.success) return resetSelection(result.error.issues[0].message)
    resetSelection()
    setFile(result.data)
  }

  function save() {
    if (!file || !ready || upload.isPending) return
    setError('')
    upload.mutate(file, {
      onSuccess: () => {
        setOpen(false)
        toast.success('Đã cập nhật ảnh đại diện.')
      },
      onError: err =>
        setError(
          getServerErrorMessage(err, 'Không thể lưu ảnh. Vui lòng thử lại.')
        ),
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (upload.isPending) return
        if (next) resetSelection()
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button type='button' variant='outline' size='sm'>
          <Camera className='text-brand-strong' />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        className='max-h-[90dvh] overflow-y-auto sm:max-w-md'
        showCloseButton={!upload.isPending}
      >
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            Chọn ảnh tĩnh JPG, PNG hoặc WebP tối đa 2 MB. Mỗi chiều từ 128 đến
            2048 px.
          </DialogDescription>
        </DialogHeader>
        <input
          ref={input}
          hidden
          type='file'
          accept={avatarAccept}
          aria-label='Chọn ảnh đại diện'
          onChange={event => {
            selectFiles(event.currentTarget.files)
            event.currentTarget.value = ''
          }}
        />
        <button
          type='button'
          disabled={upload.isPending}
          className={cn(
            'flex min-h-48 min-w-0 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/25 p-5 text-sm transition-colors hover:border-brand hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait [&>*]:pointer-events-none',
            dragging && 'border-brand bg-brand/10'
          )}
          onClick={() => input.current?.click()}
          onDragOver={event => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault()
            setDragging(false)
            selectFiles(event.dataTransfer.files)
          }}
        >
          {file ? (
            <>
              <BlobImage
                file={file}
                alt='Xem trước ảnh đại diện'
                className='size-32 rounded-full object-cover ring-2 ring-brand/25 ring-offset-2 ring-offset-background'
                onLoad={({ currentTarget }) => {
                  if (
                    !validAvatarDimensions(
                      currentTarget.naturalWidth,
                      currentTarget.naturalHeight
                    )
                  ) {
                    resetSelection('Mỗi chiều ảnh phải từ 128 đến 2048 px.')
                    return
                  }
                  setReady(true)
                }}
                onError={() =>
                  resetSelection('Không đọc được ảnh. Vui lòng chọn ảnh khác.')
                }
              />
              <span className='max-w-full truncate text-xs text-muted-foreground'>
                {file.name}
              </span>
              <span className='flex items-center gap-2 font-medium text-brand-strong'>
                <RefreshCw className='size-4' /> Chọn ảnh khác
              </span>
            </>
          ) : (
            <>
              <span className='rounded-full bg-brand/10 p-3 text-brand-strong'>
                <ImageUp className='size-6' />
              </span>
              <span className='font-medium text-brand-strong'>
                Chọn ảnh từ máy
              </span>
              <span className='text-xs text-muted-foreground'>
                Hoặc kéo và thả ảnh vào đây
              </span>
            </>
          )}
        </button>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            disabled={upload.isPending}
            onClick={() => setOpen(false)}
          >
            Hủy
          </Button>
          <Button
            type='button'
            disabled={!ready}
            loading={upload.isPending}
            loadingText='Đang lưu...'
            onClick={save}
          >
            Lưu ảnh
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
