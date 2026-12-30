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
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

interface SignInProps {
  redirectTo?: string
}

export function SignIn({ redirectTo }: SignInProps) {
  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-start'>
          <CardTitle className='text-2xl leading-[1.33] font-bold tracking-tight'>
            <h1>Đăng nhập</h1>
          </CardTitle>
          <CardDescription>
            Nhập email và mật khẩu để truy cập hệ thống quản lý thực tập.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <UserAuthForm redirectTo={redirectTo} />
        </CardContent>

        <CardFooter className='flex flex-col gap-4 pt-0'>
          <Separator />
          <p className='text-center text-xs leading-relaxed text-muted-foreground'>
            Chưa có tài khoản? Vui lòng liên hệ quản trị viên để được cấp quyền
            truy cập, hoặc{' '}
            <Link
              to='/'
              className='rounded-xs font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
            >
              quay về trang chủ
            </Link>
            .
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
