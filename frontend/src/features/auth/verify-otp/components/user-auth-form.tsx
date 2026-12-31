import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { AlertCircle, Loader2 } from 'lucide-react'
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
import {
  registerApi,
  sendOtpApi,
  verifyOtpApi,
  type OtpPurpose,
} from '@/lib/api-client'
import { getServerErrorMessage } from '@/lib/handle-server-error'
import { PENDING_REGISTRATION_KEY } from '../../utils'
import { verifyOtpSchema, type VerifyOtpFormValues } from '../data/schema'

interface UserAuthFormProps {
  email: string
  purpose: OtpPurpose
  redirectTo?: string
}

const RESEND_COOLDOWN_SECONDS = 60

const PURPOSE_REDIRECTS: Record<OtpPurpose, string> = {
  register: '/sign-up',
  'forgot-password': '/forgot-password',
}

interface PendingRegistration {
  email: string
  password: string
  hoTen: string
  soDienThoai: string
  ngaySinh: string
  gioiTinh: 'NAM' | 'NU' | 'KHAC'
  soCanCuoc: string
}

function getSignUpErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response?.status === 409) {
    return 'Email hoặc số căn cước đã được sử dụng.'
  }
  return getServerErrorMessage(error, 'Đăng ký thất bại. Vui lòng thử lại sau.')
}

function getOtpErrorMessage(error: unknown): string {
  if (error instanceof AxiosError && error.response?.status === 400) {
    return 'Mã OTP không đúng hoặc đã hết hạn. Vui lòng thử lại.'
  }
  return getServerErrorMessage(error, 'Xác thực OTP thất bại. Vui lòng thử lại sau.')
}

export function UserAuthForm({ email, purpose, redirectTo }: UserAuthFormProps) {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  const form = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { code: '' },
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown(c => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const { mutate, isPending } = useMutation({
    mutationFn: (values: VerifyOtpFormValues) =>
      verifyOtpApi({ email, purpose, code: values.code }),
    onSuccess: async data => {
      if (purpose === 'register') {
        await completeRegistration()
        return
      }
      if (purpose === 'forgot-password' && data.token) {
        toast.success('Xác thực thành công.')
        navigate({ href: `/reset-password#token=${data.token}`, replace: true })
        return
      }
      toast.success('Xác thực thành công.')
      navigate({
        href: redirectTo || PURPOSE_REDIRECTS[purpose],
        replace: true,
      })
    },
    onError: error => {
      setServerError(getOtpErrorMessage(error))
    },
  })

  async function completeRegistration() {
    const raw = sessionStorage.getItem(PENDING_REGISTRATION_KEY)
    sessionStorage.removeItem(PENDING_REGISTRATION_KEY)
    if (!raw) {
      navigate({ to: '/sign-up', replace: true })
      return
    }
    try {
      const values = JSON.parse(raw) as PendingRegistration
      await registerApi({
        email: values.email,
        password: values.password,
        fullName: values.hoTen,
        phoneNumber: values.soDienThoai,
        dateOfBirth: values.ngaySinh,
        gender: values.gioiTinh,
        identityNumber: values.soCanCuoc,
      })
      toast.success('Đăng ký thành công. Vui lòng đăng nhập.')
      navigate({ to: '/sign-in', search: { redirect: redirectTo }, replace: true })
    } catch (error) {
      setServerError(getSignUpErrorMessage(error))
      navigate({ to: '/sign-up', replace: true })
    }
  }

  const { mutate: resend, isPending: isResending } = useMutation({
    mutationFn: () => sendOtpApi({ email, purpose }),
    onSuccess: () => {
      setCooldown(RESEND_COOLDOWN_SECONDS)
      toast.success('Đã gửi lại mã OTP. Vui lòng kiểm tra email.')
    },
    onError: error => {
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
                  inputMode='numeric'
                  autoComplete='one-time-code'
                  placeholder='••••••'
                  maxLength={6}
                  disabled={isPending}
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

        <Button type='submit' className='w-full' disabled={isPending}>
          {isPending && <Loader2 className='size-4 animate-spin' />}
          {isPending ? 'Đang xác thực...' : 'Xác nhận'}
        </Button>

        <Button
          type='button'
          variant='link'
          className='h-auto p-0'
          disabled={isResending || cooldown > 0}
          onClick={() => resend()}
        >
          {isResending && <Loader2 className='size-4 animate-spin' />}
          {cooldown > 0
            ? `Gửi lại mã sau ${cooldown}s`
            : 'Gửi lại mã OTP'}
        </Button>
      </form>
    </Form>
  )
}
