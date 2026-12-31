import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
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
import { forgotPasswordApi } from '@/lib/api-client'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
import { otpPage } from '../../utils'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

export function UserAuthForm({ redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()
  const resetVerified = useLocation({
    select: location => location.state.resetVerified,
  })

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  const { mutate, isPending, error } = useMutation({
    mutationFn: forgotPasswordApi,
    onSuccess: (challenge, values) => {
      navigate(otpPage(challenge, values.email, redirectTo))
    },
    onError: err => {
      if (isServerOrNetworkError(err)) {
        toast.error(getServerErrorMessage(err))
      }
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

        <p className='text-center text-sm text-muted-foreground'>
          {resetVerified
            ? 'Mã OTP trước đã được sử dụng. Vui lòng nhập email để nhận mã mới.'
            : 'Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu.'}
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
