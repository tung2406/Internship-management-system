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
import { forgotPasswordApi } from '@/lib/api-client'
import { toast } from 'sonner'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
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

  const { mutate, isPending, data, error } = useMutation({
    mutationFn: forgotPasswordApi,
    onError: err => {
      if (isServerOrNetworkError(err)) {
        toast.error(getServerErrorMessage(err))
      }
    },
  })

  if (data) {
    return (
      <div className='space-y-4 text-center'>
        <div className='mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10'>
          <svg
            className='size-6 text-primary'
            fill='none'
            stroke='currentColor'
            viewBox='0 0 24 24'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth={2}
              d='M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'
            />
          </svg>
        </div>
        <div className='space-y-2'>
          <h3 className='text-lg font-semibold'>Kiểm tra email của bạn</h3>
          <p className='text-sm text-muted-foreground'>{data.message}</p>
        </div>
        <Button
          type='button'
          variant='outline'
          className='w-full'
          onClick={() =>
            navigate({ to: '/sign-in', search: { redirect: redirectTo } })
          }
        >
          Quay lại đăng nhập
        </Button>
      </div>
    )
  }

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
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.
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
          {isPending ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}
        </Button>
      </form>
    </Form>
  )
}
