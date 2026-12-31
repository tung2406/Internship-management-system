import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  NEW_PASSWORD_MIN,
  todayInVietnam,
} from '@/features/auth/validation'
import { isServerOrNetworkError } from '@/lib/handle-server-error'
import {
  MANAGED_ROLE_LABELS,
  accountError,
  accountsQueryKey,
  creatableRoles,
  createAccount,
  createAccountSchema,
  type CreateAccountInput,
  type ManagedAccountRole,
} from '../api'

type AccountGender = NonNullable<CreateAccountInput['gender']>
type FieldErrors = Partial<
  Record<keyof CreateAccountInput | 'form', string>
>

export function CreateAccountDialog({ onClose }: { onClose: () => void }) {
  const client = useQueryClient()
  const [role, setRole] = useState<ManagedAccountRole>('HR')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [identityNumber, setIdentityNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState<AccountGender | ''>('')
  const [errors, setErrors] = useState<FieldErrors>({})

  const clearError = (key: keyof FieldErrors) => {
    setErrors(prev => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  const save = useMutation({
    mutationFn: createAccount,
    gcTime: 0,
    onSuccess: async ({ message }) => {
      await client.invalidateQueries({ queryKey: accountsQueryKey })
      toast.success(message)
      onClose()
    },
    onError: (error: unknown) => {
      if (isServerOrNetworkError(error)) {
        setErrors(prev => ({ ...prev, form: undefined }))
        toast.error(accountError(error))
        return
      }
      setErrors({ form: accountError(error) })
    },
  })

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const raw = {
      role,
      fullName,
      email,
      password,
      phoneNumber: phoneNumber.trim() ? phoneNumber : undefined,
      identityNumber: identityNumber.trim() ? identityNumber : undefined,
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
    }

    const parsed = createAccountSchema.safeParse(raw)
    if (!parsed.success) {
      const nextErrors: FieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CreateAccountInput | undefined
        if (key && !nextErrors[key]) nextErrors[key] = issue.message
      }
      setErrors(nextErrors)
      return
    }

    setErrors({})
    save.mutate(parsed.data)
  }

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !save.isPending) onClose()
      }}
    >
      <DialogContent className='max-h-[90svh] overflow-y-auto sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>Tạo tài khoản mới</DialogTitle>
          <DialogDescription>
            Tạo tài khoản cho HR, Mentor hoặc Thực tập sinh. Các trường thông
            tin cá nhân có thể bổ sung sau.
          </DialogDescription>
        </DialogHeader>

        <form noValidate autoComplete='off' onSubmit={handleSubmit} className='space-y-4'>
          {errors.form && (
            <Alert variant='destructive'>
              <AlertCircle className='size-4' />
              <AlertDescription>{errors.form}</AlertDescription>
            </Alert>
          )}

          <fieldset disabled={save.isPending} className='space-y-4'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2'>
                <Label htmlFor='acc-role'>
                  Vai trò <span className='text-destructive'>*</span>
                </Label>
                <Select
                  value={role}
                  onValueChange={val => {
                    setRole(val as ManagedAccountRole)
                    clearError('role')
                  }}
                >
                  <SelectTrigger id='acc-role' className='w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {creatableRoles.map(item => (
                      <SelectItem key={item} value={item}>
                        {MANAGED_ROLE_LABELS[item]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.role && (
                  <p className='text-xs text-destructive'>{errors.role}</p>
                )}
              </div>

              <div className='space-y-2'>
                <Label htmlFor='acc-full-name'>
                  Họ và tên <span className='text-destructive'>*</span>
                </Label>
                <Input
                  id='acc-full-name'
                  placeholder='Nguyễn Văn A'
                  maxLength={150}
                  value={fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  onChange={e => {
                    setFullName(e.target.value)
                    clearError('fullName')
                  }}
                />
                {errors.fullName && (
                  <p className='text-xs text-destructive'>{errors.fullName}</p>
                )}
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='acc-email'>
                Email <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='acc-email'
                type='email'
                placeholder='nguoidung@edunera.vn'
                maxLength={150}
                value={email}
                aria-invalid={Boolean(errors.email)}
                onChange={e => {
                  setEmail(e.target.value)
                  clearError('email')
                }}
              />
              {errors.email && (
                <p className='text-xs text-destructive'>{errors.email}</p>
              )}
            </div>

            <div className='space-y-2'>
              <Label htmlFor='acc-password'>
                Mật khẩu <span className='text-destructive'>*</span>
              </Label>
              <PasswordInput
                id='acc-password'
                autoComplete='new-password'
                placeholder={`Tối thiểu ${NEW_PASSWORD_MIN} ký tự`}
                value={password}
                aria-invalid={Boolean(errors.password)}
                onChange={e => {
                  setPassword(e.target.value)
                  clearError('password')
                }}
              />
              <p className='text-xs text-muted-foreground'>
                Mật khẩu tối thiểu {NEW_PASSWORD_MIN} ký tự (tối đa 72 byte),
                không chỉ gồm khoảng trắng.
              </p>
              {errors.password && (
                <p className='text-xs text-destructive'>{errors.password}</p>
              )}
            </div>

            <div className='space-y-3 border-t pt-4'>
              <p className='text-xs font-medium text-muted-foreground'>
                Thông tin cá nhân (tùy chọn)
              </p>

              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='acc-phone'>Số điện thoại</Label>
                  <Input
                    id='acc-phone'
                    type='tel'
                    placeholder='0912345678'
                    maxLength={11}
                    value={phoneNumber}
                    aria-invalid={Boolean(errors.phoneNumber)}
                    onChange={e => {
                      setPhoneNumber(e.target.value)
                      clearError('phoneNumber')
                    }}
                  />
                  {errors.phoneNumber && (
                    <p className='text-xs text-destructive'>
                      {errors.phoneNumber}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='acc-cccd'>Số CCCD</Label>
                  <Input
                    id='acc-cccd'
                    placeholder='12 chữ số'
                    maxLength={12}
                    value={identityNumber}
                    aria-invalid={Boolean(errors.identityNumber)}
                    onChange={e => {
                      setIdentityNumber(e.target.value)
                      clearError('identityNumber')
                    }}
                  />
                  {errors.identityNumber && (
                    <p className='text-xs text-destructive'>
                      {errors.identityNumber}
                    </p>
                  )}
                </div>
              </div>

              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='acc-dob'>Ngày sinh</Label>
                  <Input
                    id='acc-dob'
                    type='date'
                    max={todayInVietnam()}
                    value={dateOfBirth}
                    aria-invalid={Boolean(errors.dateOfBirth)}
                    onChange={e => {
                      setDateOfBirth(e.target.value)
                      clearError('dateOfBirth')
                    }}
                  />
                  {errors.dateOfBirth && (
                    <p className='text-xs text-destructive'>
                      {errors.dateOfBirth}
                    </p>
                  )}
                </div>

                <div className='space-y-2'>
                  <Label>Giới tính</Label>
                  <RadioGroup
                    value={gender}
                    onValueChange={val => setGender(val as AccountGender)}
                    className='flex h-9 items-center gap-4'
                  >
                    <div className='flex items-center gap-1.5'>
                      <RadioGroupItem value='NAM' id='acc-gender-nam' />
                      <Label htmlFor='acc-gender-nam' className='font-normal'>
                        Nam
                      </Label>
                    </div>
                    <div className='flex items-center gap-1.5'>
                      <RadioGroupItem value='NU' id='acc-gender-nu' />
                      <Label htmlFor='acc-gender-nu' className='font-normal'>
                        Nữ
                      </Label>
                    </div>
                    <div className='flex items-center gap-1.5'>
                      <RadioGroupItem value='KHAC' id='acc-gender-khac' />
                      <Label htmlFor='acc-gender-khac' className='font-normal'>
                        Khác
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            </div>
          </fieldset>

          <DialogFooter className='gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              disabled={save.isPending}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button
              type='submit'
              loading={save.isPending}
              loadingText='Đang tạo...'
            >
              Tạo tài khoản
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
