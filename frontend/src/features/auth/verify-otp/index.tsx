import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { AuthLayout } from '../auth-layout'
import type { OtpPurpose } from '@/lib/api-client'
import { UserAuthForm } from './components/user-auth-form'

interface VerifyOtpProps {
  email: string
  purpose: OtpPurpose
  redirectTo?: string
}

const PURPOSE_LABELS: Record<OtpPurpose, string> = {
  register: 'đăng ký tài khoản',
  'forgot-password': 'đặt lại mật khẩu',
}

export function VerifyOtp({ email, purpose, redirectTo }: VerifyOtpProps) {
  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-start'>
          <CardTitle className='text-2xl leading-[1.33] font-bold tracking-tight'>
            <h1>Xác thực OTP</h1>
          </CardTitle>
          <CardDescription>
            Nhập mã 6 chữ số đã gửi đến <strong>{email}</strong> để{' '}
            {PURPOSE_LABELS[purpose]}.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <UserAuthForm
            email={email}
            purpose={purpose}
            redirectTo={redirectTo}
          />
        </CardContent>

        <CardFooter className='flex flex-col gap-4 pt-0'>
          <Separator />
          <p className='text-center text-xs leading-relaxed text-muted-foreground'>
            Không nhận được mã? Kiểm tra thư mục spam hoặc gửi lại mã sau ít
            phút.
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
