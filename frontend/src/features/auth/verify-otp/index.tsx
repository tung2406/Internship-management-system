import { Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { OtpPurpose, OtpRequest } from '@/lib/api-client'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

export interface VerifyOtpProps extends OtpRequest {
  rememberMe: boolean
  expiresIn: number
  resendAt: number
  redirectTo?: string
  onReset: (token: string) => void
}

const PURPOSE_LABELS: Record<OtpPurpose, string> = {
  register: 'đăng ký tài khoản',
  login: 'đăng nhập',
  'forgot-password': 'đặt lại mật khẩu',
}

const START_PAGES = {
  register: '/sign-up',
  login: '/sign-in',
  'forgot-password': '/forgot-password',
} as const

export function VerifyOtp(props: VerifyOtpProps) {
  const { email, purpose } = props

  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-start'>
          <CardTitle className='text-2xl leading-[1.33] font-bold tracking-tight'>
            <h1>Xác thực OTP</h1>
          </CardTitle>
          <CardDescription>
            Nhập mã 6 chữ số từ email{' '}
            <strong className='break-all'>{email}</strong> để{' '}
            {PURPOSE_LABELS[purpose]}. Mã có hiệu lực {props.expiresIn / 60}{' '}
            phút.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <UserAuthForm key={props.resendAt} {...props} />
        </CardContent>

        <CardFooter className='flex flex-col gap-4 pt-0'>
          <Separator />
          <p className='text-center text-xs leading-relaxed text-muted-foreground'>
            Nếu chưa nhận được mã, hãy kiểm tra thư mục spam.
          </p>
          <Link
            to={START_PAGES[purpose]}
            search={{ redirect: props.redirectTo }}
            className='text-sm underline underline-offset-4'
          >
            Bắt đầu lại
          </Link>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
