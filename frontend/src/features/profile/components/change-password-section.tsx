import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { ShieldCheck } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { PasswordChecklist } from '@/features/auth/components/password-checklist'
import { NEW_PASSWORD_MIN } from '@/features/auth/validation'
import { changePasswordApi } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../change-password-schema'

const fields = [
  {
    name: 'currentPassword',
    label: 'Mật khẩu hiện tại',
    placeholder: 'Nhập mật khẩu hiện tại',
  },
  {
    name: 'newPassword',
    label: 'Mật khẩu mới',
    placeholder: `Ít nhất ${NEW_PASSWORD_MIN} ký tự`,
  },
  {
    name: 'confirmPassword',
    label: 'Xác nhận mật khẩu mới',
    placeholder: 'Nhập lại mật khẩu mới',
  },
] as const

export function ChangePasswordSection() {
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })
  const newPassword = useWatch({ control: form.control, name: 'newPassword' })
  const { mutate, isPending, reset } = useMutation({
    mutationFn: changePasswordApi,
    gcTime: 0,
    onSuccess: ({ message }) => {
      form.reset()
      toast.success(message)
    },
    onError: error => {
      const message = getServerErrorMessage(error)
      if (
        isAxiosError(error) &&
        error.response?.data?.code === 'CURRENT_PASSWORD_INVALID'
      ) {
        form.setError('currentPassword', { message })
        return
      }
      toast.error(message)
    },
  })

  function onSubmit({
    currentPassword,
    newPassword,
  }: ChangePasswordFormValues) {
    mutate({ currentPassword, newPassword }, { onSettled: reset })
  }

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <ShieldCheck className='size-5 text-brand-strong' />
          Đổi mật khẩu
        </CardTitle>
        <CardDescription>
          Sau khi đổi mật khẩu, bạn vẫn đăng nhập trên thiết bị này. Các phiên
          đăng nhập khác sẽ kết thúc.
        </CardDescription>
      </CardHeader>
      <CardContent className='@container'>
        <Form {...form}>
          <form
            className='grid items-start gap-5 @2xl:grid-cols-[1.2fr_1fr] @2xl:gap-x-8'
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
          >
            <div className='grid gap-5'>
              {fields.map(({ name, label, placeholder }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <PasswordInput
                          {...field}
                          autoComplete={
                            name === 'currentPassword'
                              ? 'current-password'
                              : 'new-password'
                          }
                          placeholder={placeholder}
                          disabled={isPending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            <div className='space-y-2 rounded-lg border bg-muted/40 p-4'>
              <h3 className='text-sm font-medium'>Yêu cầu mật khẩu mới</h3>
              <PasswordChecklist password={newPassword} />
            </div>
            <Button
              type='submit'
              className='sm:justify-self-start'
              loading={isPending}
              loadingText='Đang đổi mật khẩu...'
            >
              Đổi mật khẩu
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}
