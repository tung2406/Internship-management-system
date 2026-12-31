import { useMemo, useState } from 'react'
import { Check, Circle, ShieldCheck } from 'lucide-react'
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
import { cn } from '@/lib/utils'

type PasswordErrors = {
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}

const PASSWORD_RULES = [
  {
    id: 'length',
    label: 'Tối thiểu 8 ký tự',
    test: (value: string) => value.length >= 8,
  },
  {
    id: 'upper',
    label: 'Có ít nhất 1 chữ cái in hoa (A–Z)',
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    id: 'lower',
    label: 'Có ít nhất 1 chữ cái thường (a–z)',
    test: (value: string) => /[a-z]/.test(value),
  },
  {
    id: 'digit',
    label: 'Có ít nhất 1 chữ số (0–9)',
    test: (value: string) => /\d/.test(value),
  },
  {
    id: 'special',
    label: 'Có ít nhất 1 ký tự đặc biệt (ví dụ: !@#$%^&*._-)',
    test: (value: string) => /[^A-Za-z0-9\s]/.test(value),
  },
  {
    id: 'no-space',
    label: 'Không chứa khoảng trắng',
    test: (value: string) => value.length > 0 && !/\s/.test(value),
  },
] as const

export function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<PasswordErrors>({})
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [saving, setSaving] = useState(false)

  const ruleResults = useMemo(
    () =>
      PASSWORD_RULES.map(rule => ({
        ...rule,
        passed: rule.test(newPassword),
      })),
    [newPassword]
  )

  const allRulesPassed = ruleResults.every(rule => rule.passed)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setAttemptedSubmit(true)
    const nextErrors: PasswordErrors = {}

    if (!currentPassword) {
      nextErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.'
    }
    if (!newPassword) {
      nextErrors.newPassword = 'Vui lòng nhập mật khẩu mới.'
    } else if (!allRulesPassed) {
      nextErrors.newPassword =
        'Mật khẩu mới chưa đáp ứng đủ các yêu cầu bảo mật bên dưới.'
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
    // shortcut: giả lập gọi API đổi mật khẩu; khi BE thêm POST /auth/change-password phải đồng bộ cùng bộ 6 rule validate này
    window.setTimeout(() => {
      setSaving(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setAttemptedSubmit(false)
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
            Sử dụng mật khẩu mạnh để bảo vệ tài khoản của bạn.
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
              placeholder='Nhập mật khẩu mới'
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

            <ul
              aria-label='Yêu cầu đặt mật khẩu mạnh'
              className='space-y-1 pt-1 text-xs'
            >
              {ruleResults.map(rule => (
                <li
                  key={rule.id}
                  className={cn(
                    'flex items-center gap-2 transition-colors',
                    rule.passed
                      ? 'text-teal-700 dark:text-teal-400'
                      : attemptedSubmit
                        ? 'text-destructive'
                        : 'text-muted-foreground'
                  )}
                >
                  {rule.passed ? (
                    <Check className='size-3.5 shrink-0' />
                  ) : (
                    <Circle className='size-3 shrink-0' />
                  )}
                  <span>{rule.label}</span>
                </li>
              ))}
            </ul>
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
