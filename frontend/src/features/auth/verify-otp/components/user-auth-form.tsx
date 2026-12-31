import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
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
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { sendOtpApi, verifyOtpApi } from '@/lib/api-client'
import {
  getServerErrorMessage,
  isServerOrNetworkError,
} from '@/lib/handle-server-error'
import { useAuthStore } from '@/stores/auth-store'
import type { VerifyOtpProps } from '..'
import { getSafeRedirectPath, otpPage } from '../../utils'
import { verifyOtpSchema, type VerifyOtpFormValues } from '../data/schema'

function remainingSeconds(resendAt: number) {
  return Math.max(0, Math.ceil((resendAt - Date.now()) / 1000))
}

function getOtpErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response?.status === 400) {
    return 'Mã OTP không đúng hoặc đã hết hạn. Vui lòng thử lại.'
  }
  return getServerErrorMessage(
    error,
    'Xác thực OTP thất bại. Vui lòng thử lại sau.'
  )
}

export function UserAuthForm({
  email,
  purpose,
  requestId,
  rememberMe,
  resendAt,
  expiresIn,
  redirectTo,
  onReset,
}: VerifyOtpProps) {
  const request = { email, purpose, requestId }
  const auth = useAuthStore(state => state.auth)
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(() => remainingSeconds(resendAt))

  const form = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { code: '' },
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(
      () => setCooldown(remainingSeconds(resendAt)),
      1000
    )
    return () => clearTimeout(timer)
  }, [cooldown, resendAt])

  const { mutate, isPending } = useMutation({
    mutationFn: (values: VerifyOtpFormValues) =>
      verifyOtpApi({ ...request, code: values.code }),
    gcTime: 0,
    onSuccess: result => {
      if ('accessToken' in result) {
        auth.setAccessToken(result.accessToken, rememberMe)
        auth.setUser(result.user)
        toast.success('Đăng nhập thành công.')
        navigate({ href: getSafeRedirectPath(redirectTo), replace: true })
      } else if ('token' in result) {
        onReset(result.token)
      } else {
        toast.success(result.message)
        navigate({
          to: '/sign-in',
          search: { redirect: redirectTo },
          replace: true,
        })
      }
    },
    onError: error => {
      if (
        purpose === 'register' &&
        error instanceof AxiosError &&
        error.response?.status === 409
      ) {
        toast.error(getServerErrorMessage(error))
        navigate({
          to: '/sign-up',
          search: { redirect: redirectTo },
          replace: true,
        })
        return
      }
      if (isServerOrNetworkError(error)) {
        setServerError(null)
        toast.error(getOtpErrorMessage(error))
        return
      }
      setServerError(getOtpErrorMessage(error))
    },
  })

  const { mutate: resend, isPending: isResending } = useMutation({
    mutationFn: () => sendOtpApi(request),
    onSuccess: result => {
      navigate(otpPage(result, email, redirectTo, rememberMe))
      toast.success(result.message)
    },
    onError: error => {
      const retryAfter =
        error instanceof AxiosError && error.response?.data?.retryAfter
      if (retryAfter > 0) {
        navigate(
          otpPage(
            { requestId, purpose, expiresIn, resendAfter: retryAfter },
            email,
            redirectTo,
            rememberMe
          )
        )
      }
      toast.error(getServerErrorMessage(error, 'Gửi lại mã OTP thất bại.'))
    },
  })

  function onSubmit(values: VerifyOtpFormValues) {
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
          name='code'
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input
                  aria-label='Mã OTP'
                  inputMode='numeric'
                  autoComplete='one-time-code'
                  placeholder='••••••'
                  maxLength={6}
                  disabled={isPending || isResending}
                  className='h-12 text-center text-lg font-semibold tracking-[0.5em]'
                  {...field}
                  onChange={e =>
                    field.onChange(e.target.value.replace(/\D/g, ''))
                  }
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type='submit'
          className='w-full'
          disabled={isPending || isResending}
        >
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang xác thực...' : 'Xác nhận'}
        </Button>

        <Button
          type='button'
          variant='link'
          className='h-auto p-0'
          disabled={isPending || isResending || cooldown > 0}
          onClick={() => resend()}
        >
          {isResending && <Loader2 className='size-4 animate-spin' />}
          {cooldown > 0 ? `Gửi lại mã sau ${cooldown}s` : 'Gửi lại mã OTP'}
        </Button>
      </form>
    </Form>
  )
}
