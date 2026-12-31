import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { resetPasswordApi } from '@/lib/api-client'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
import { useAuthStore } from '@/stores/auth-store'
import { NEW_PASSWORD_MIN } from '../../validation'
import { PasswordChecklist } from '../../components/password-checklist'
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../data/schema'

export function UserAuthForm({
  token,
  redirectTo,
}: {
  token: string
  redirectTo?: string
}) {
  const navigate = useNavigate()
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  })
  const newPassword = useWatch({ control: form.control, name: 'newPassword' })
  const { mutate, isPending, error } = useMutation({
    gcTime: 0,
    mutationFn: ({ newPassword }: ResetPasswordFormValues) =>
      resetPasswordApi({ token, newPassword }),
    onError: err => {
      if (isServerOrNetworkError(err)) {
        toast.error(getServerErrorMessage(err))
      }
    },
    onSuccess: ({ message }) => {
      toast.success(message)
      // Reload to recheck a saved session, which may belong to another account.
      if (useAuthStore.getState().auth.accessToken) {
        window.location.replace('/sign-in')
        return
      }
      navigate({
        to: '/sign-in',
        search: { redirect: redirectTo },
        replace: true,
      })
    },
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(values => mutate(values))}
        className='grid gap-4'
        noValidate
      >
        {error && !isServerOrNetworkError(error) && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription>{getServerErrorMessage(error)}</AlertDescription>
          </Alert>
        )}
        {(['newPassword', 'confirmPassword'] as const).map(name => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {name === 'newPassword'
                    ? 'Mật khẩu mới'
                    : 'Xác nhận mật khẩu mới'}
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete='new-password'
                    placeholder={
                      name === 'newPassword'
                        ? `Ít nhất ${NEW_PASSWORD_MIN} ký tự`
                        : 'Nhập lại mật khẩu'
                    }
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                {name === 'newPassword' && newPassword.length > 0 && (
                  <PasswordChecklist password={newPassword} />
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        <Button type='submit' loading={isPending} loadingText='Đang đặt lại...'>
          Đặt lại mật khẩu
        </Button>
      </form>
    </Form>
  )
}
