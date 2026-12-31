import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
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
import { NEW_PASSWORD_MIN, todayInVietnam } from '@/features/auth/validation'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import {
  MANAGED_ROLE_LABELS,
  accountsQueryKey,
  creatableRoles,
  createAccount,
  createAccountSchema,
  type CreateAccountInput,
} from '../api'

const fields = [
  ['fullName', 'Họ tên *', 'text'],
  ['role', 'Vai trò *', 'select'],
  ['email', 'Email *', 'email'],
  ['password', 'Mật khẩu *', 'password'],
  ['phoneNumber', 'Số điện thoại', 'tel'],
  ['identityNumber', 'Số CCCD', 'text'],
  ['dateOfBirth', 'Ngày sinh', 'date'],
  ['gender', 'Giới tính', 'select'],
] as const

export function CreateAccountDialog({ onClose }: { onClose: () => void }) {
  const client = useQueryClient()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema),
  })
  const save = useMutation({
    mutationFn: createAccount,
    gcTime: 0,
    onSuccess: async ({ message }) => {
      await client.invalidateQueries({ queryKey: accountsQueryKey })
      toast.success(message)
      onClose()
    },
  })

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !save.isPending) onClose()
      }}
    >
      <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>Tạo tài khoản mới</DialogTitle>
          <DialogDescription>
            Các trường có dấu * là bắt buộc.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          autoComplete='off'
          className='space-y-5'
          onSubmit={handleSubmit(values => save.mutate(values))}
        >
          <fieldset
            disabled={save.isPending}
            className='grid gap-4 sm:grid-cols-2'
          >
            {fields.map(([name, label, type]) => {
              const id = `account-${name}`
              const error = errors[name]
              const props = {
                id,
                'aria-invalid': !!error,
                'aria-describedby': error ? `${id}-error` : undefined,
                ...register(name, {
                  setValueAs: value => (value === '' ? undefined : value),
                }),
              }
              return (
                <div key={name} className='min-w-0 space-y-2'>
                  <Label htmlFor={id}>{label}</Label>
                  {type === 'select' ? (
                    <select
                      {...props}
                      className='h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs'
                    >
                      {name === 'role' ? (
                        <>
                          <option value=''>Chọn vai trò</option>
                          {creatableRoles.map(role => (
                            <option key={role} value={role}>
                              {MANAGED_ROLE_LABELS[role]}
                            </option>
                          ))}
                        </>
                      ) : (
                        <>
                          <option value=''>Chưa cập nhật</option>
                          <option value='NAM'>Nam</option>
                          <option value='NU'>Nữ</option>
                          <option value='KHAC'>Khác</option>
                        </>
                      )}
                    </select>
                  ) : type === 'password' ? (
                    <PasswordInput
                      {...props}
                      autoComplete='new-password'
                      placeholder={`Ít nhất ${NEW_PASSWORD_MIN} ký tự`}
                    />
                  ) : (
                    <Input
                      {...props}
                      type={type}
                      max={type === 'date' ? todayInVietnam() : undefined}
                    />
                  )}
                  {error && (
                    <p id={`${id}-error`} className='text-sm text-destructive'>
                      {error.message}
                    </p>
                  )}
                </div>
              )
            })}
          </fieldset>
          {save.isError && (
            <Alert variant='destructive'>
              <AlertDescription>
                {getServerErrorMessage(save.error)}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={onClose}
              disabled={save.isPending}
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
