import { Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { authFields } from '../validation'
import { UserAuthForm } from './components/user-auth-form'

export function ResetPassword({ token }: { token: string }) {
  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-center'>
          <CardTitle className='text-2xl font-bold tracking-tight'>
            <h1>Đặt lại mật khẩu</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {authFields.resetToken.safeParse(token).success ? (
            <UserAuthForm token={token} />
          ) : (
            <p role='alert' className='text-center text-sm text-destructive'>
              Liên kết đặt lại mật khẩu không hợp lệ.
            </p>
          )}
        </CardContent>
        <CardFooter className='justify-center'>
          <Link
            to='/forgot-password'
            className='text-sm underline underline-offset-4'
          >
            Yêu cầu liên kết mới
          </Link>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
