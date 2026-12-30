import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AlertCircle, Loader2 } from 'lucide-react'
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
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

export function UserAuthForm({ }: UserAuthFormProps) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: async (values: ForgotPasswordFormValues) => {
      // TODO: Call forgotPasswordApi when backend is ready
      console.log('Forgot password email:', values.email)
      await new Promise(resolve => setTimeout(resolve, 1000))
      return { message: 'Đã gửi email đặt lại mật khẩu' }
    },
    onSuccess: () => {
      setIsSuccess(true)
      toast.success('Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.')
    },
    onError: () => {
      setServerError('Không thể gửi email. Vui lòng thử lại sau.')
    },
  })

  function onSubmit(values: ForgotPasswordFormValues) {
    setServerError(null)
    mutate(values)
  }

  if (isSuccess) {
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
          <p className='text-sm text-muted-foreground'>
            Chúng tôi đã gửi link đặt lại mật khẩu đến{' '}
            <span className='font-medium text-foreground'>{form.watch('email')}</span>
          </p>
        </div>
        <Button
          type='button'
          variant='outline'
          className='w-full'
          onClick={() => navigate({ href: '/sign-in' })}
        >
          Quay lại đăng nhập
        </Button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className='grid gap-4'
        noValidate
      >
        {serverError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <div className='space-y-2 text-center'>
          <h3 className='text-lg font-semibold'>Quên mật khẩu?</h3>
          <p className='text-sm text-muted-foreground'>
            Nhập email của bạn để nhận link đặt lại mật khẩu
          </p>
        </div>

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
          {isPending ? 'Đang gửi...' : 'Gửi link đặt lại'}
        </Button>
      </form>
    </Form>
  )
}
