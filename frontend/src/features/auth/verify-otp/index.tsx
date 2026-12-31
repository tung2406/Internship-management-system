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
import { UserAuthForm } from './components/user-auth-form'

interface VerifyOtpProps {
  email: string
  redirectTo?: string
}

export function VerifyOtp({ email, redirectTo }: VerifyOtpProps) {
  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-start'>
          <CardTitle className='text-2xl leading-[1.33] font-bold tracking-tight'>
            <h1>Xác thực OTP</h1>
          </CardTitle>
          <CardDescription>
            Nhập mã 6 chữ số đã gửi đến <strong>{email}</strong> để hoàn tất
            đăng ký tài khoản.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <UserAuthForm email={email} redirectTo={redirectTo} />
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
