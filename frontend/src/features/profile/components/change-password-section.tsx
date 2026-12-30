import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Label } from '@/components/ui/label'

type PasswordErrors = {
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}

export function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<PasswordErrors>({})
  const [saving, setSaving] = useState(false)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: PasswordErrors = {}

    if (!currentPassword) {
      nextErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.'
    }
    if (!newPassword) {
      nextErrors.newPassword = 'Vui lòng nhập mật khẩu mới.'
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'Mật khẩu mới phải có ít nhất 8 ký tự.'
    } else if (newPassword === currentPassword) {
      nextErrors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.'
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới.'
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSaving(true)
    // shortcut: giả lập gọi API đổi mật khẩu; thay bằng POST /auth/change-password khi nối backend
    window.setTimeout(() => {
      setSaving(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Đã cập nhật mật khẩu thành công.')
    }, 350)
  }

  return (
    <form onSubmit={handleSubmit}>
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <ShieldCheck className='size-5 text-brand-strong' />
            Đổi mật khẩu
          </CardTitle>
          <CardDescription>
            Sử dụng mật khẩu mạnh tối thiểu 8 ký tự để bảo vệ tài khoản.
          </CardDescription>
        </CardHeader>

        <CardContent className='max-w-md space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='current-password'>
              Mật khẩu hiện tại <span className='text-destructive'>*</span>
            </Label>
            <PasswordInput
              id='current-password'
              value={currentPassword}
              autoComplete='current-password'
              placeholder='Nhập mật khẩu hiện tại'
              aria-invalid={Boolean(errors.currentPassword)}
              onChange={e => {
                setCurrentPassword(e.target.value)
                if (errors.currentPassword)
                  setErrors(prev => ({ ...prev, currentPassword: undefined }))
              }}
            />
            {errors.currentPassword && (
              <p className='text-xs text-destructive'>
                {errors.currentPassword}
              </p>
            )}
          </div>

          <div className='space-y-2'>
            <Label htmlFor='new-password'>
              Mật khẩu mới <span className='text-destructive'>*</span>
            </Label>
            <PasswordInput
              id='new-password'
              value={newPassword}
              autoComplete='new-password'
              placeholder='Tối thiểu 8 ký tự'
              aria-invalid={Boolean(errors.newPassword)}
              onChange={e => {
                setNewPassword(e.target.value)
                if (errors.newPassword)
                  setErrors(prev => ({ ...prev, newPassword: undefined }))
              }}
            />
            {errors.newPassword && (
              <p className='text-xs text-destructive'>{errors.newPassword}</p>
            )}
          </div>

          <div className='space-y-2'>
            <Label htmlFor='confirm-password'>
              Xác nhận mật khẩu mới <span className='text-destructive'>*</span>
            </Label>
            <PasswordInput
              id='confirm-password'
              value={confirmPassword}
              autoComplete='new-password'
              placeholder='Nhập lại mật khẩu mới'
              aria-invalid={Boolean(errors.confirmPassword)}
              onChange={e => {
                setConfirmPassword(e.target.value)
                if (errors.confirmPassword)
                  setErrors(prev => ({ ...prev, confirmPassword: undefined }))
              }}
            />
            {errors.confirmPassword && (
              <p className='text-xs text-destructive'>
                {errors.confirmPassword}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className='justify-end gap-2 border-t pt-6'>
          <Button
            type='submit'
            loading={saving}
            loadingText='Đang cập nhật...'
            className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
          >
            Cập nhật mật khẩu
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
