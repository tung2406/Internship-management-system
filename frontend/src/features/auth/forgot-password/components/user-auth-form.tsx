import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { Input } from '@/components/ui/input'
import { sendOtpApi } from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

export function UserAuthForm({ redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  const { mutate, isPending, error } = useMutation({
    mutationFn: (values: ForgotPasswordFormValues) =>
      sendOtpApi({ email: values.email, purpose: 'forgot-password' }),
    onSuccess: (_data, values) => {
      navigate({
        to: '/verify-otp',
        search: {
          email: values.email,
          purpose: 'forgot-password',
          redirect: redirectTo,
        },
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
        {error && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription>{getServerErrorMessage(error)}</AlertDescription>
          </Alert>
        )}

        <p className='text-center text-sm text-muted-foreground'>
          Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu.
        </p>

        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type='email'
                  autoComplete='email'
                  placeholder='ten@congty.vn'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type='submit' className='mt-1 w-full' disabled={isPending}>
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang gửi...' : 'Gửi mã OTP'}
        </Button>
      </form>
    </Form>
  )
}
