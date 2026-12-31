import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { AlertCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/password-input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { loginApi } from '@/lib/api-client'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
import { useAuthStore } from '@/stores/auth-store'
import { getSafeRedirectPath, otpPage } from '../../utils'
import { signInSchema, type SignInFormValues } from '../data/schema'

interface UserAuthFormProps {
  redirectTo?: string
}

function getSignInErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response) {
    if (error.response.status === 401) {
      return 'Email hoặc mật khẩu không chính xác.'
    }
    if (error.response.status === 403) {
      return 'Tài khoản không có quyền truy cập hoặc đã bị vô hiệu hóa.'
    }
  }
  return getServerErrorMessage(error, 'Đăng nhập thất bại. Vui lòng thử lại sau.')
}

export function UserAuthForm({ redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()
  const auth = useAuthStore(state => state.auth)
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: true,
    },
  })

  const { mutate, isPending } = useMutation({
    gcTime: 0,
    mutationFn: (values: SignInFormValues) => loginApi(values),
    onSuccess: (data, variables) => {
      if ('otpRequired' in data) {
        navigate(otpPage(data, variables.email, redirectTo, variables.rememberMe))
        return
      }
      auth.setAccessToken(data.accessToken, variables.rememberMe)
      auth.setUser(data.user)
      toast.success('Đăng nhập thành công.')
      navigate({ href: getSafeRedirectPath(redirectTo), replace: true })
    },
    onError: error => {
      if (isServerOrNetworkError(error)) {
        setServerError(null)
        toast.error(getSignInErrorMessage(error))
        return
      }
      setServerError(getSignInErrorMessage(error))
    },
  })

  function onSubmit(values: SignInFormValues) {
    setServerError(null)
    mutate(values)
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

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem>
              <div className='flex items-center justify-between gap-2'>
                <FormLabel>Mật khẩu</FormLabel>
                <button
                  type='button'
                  disabled={isPending}
                  onClick={() =>
                    navigate({
                      to: '/forgot-password',
                      search: { redirect: redirectTo },
                    })
                  }
                  className='rounded-xs text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50'
                >
                  Quên mật khẩu?
                </button>
              </div>
              <FormControl>
                <PasswordInput
                  autoComplete='current-password'
                  placeholder='••••••••'
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='rememberMe'
          render={({ field }) => (
            <FormItem className='flex flex-row items-center gap-2 space-y-0'>
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={checked => field.onChange(checked === true)}
                  disabled={isPending}
                />
              </FormControl>
              <FormLabel className='cursor-pointer text-sm font-normal text-muted-foreground'>
                Ghi nhớ đăng nhập trong 7 ngày
              </FormLabel>
            </FormItem>
          )}
        />

        <Button type='submit' className='mt-1 w-full' disabled={isPending}>
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
    </Form>
  )
}
