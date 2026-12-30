import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { AuthLayout } from '@/features/auth/auth-layout'
import { UserAuthForm } from './components/user-auth-form'

interface SignUpProps {
  redirectTo?: string
}

export function SignUp({ redirectTo }: SignUpProps) {
  return (
    <AuthLayout>
      <Card className='w-full shadow-none'>
        <CardHeader className='text-start'>
          <CardTitle className='text-2xl leading-[1.33] font-bold tracking-tight'>
            <h1>Đăng ký</h1>
          </CardTitle>
          <CardDescription>
            Nhập thông tin để tạo tài khoản và truy cập hệ thống.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <UserAuthForm redirectTo={redirectTo} />
        </CardContent>

        <CardFooter className='flex flex-col gap-4 pt-0'>
          <Separator />
          <p className='text-center text-xs leading-relaxed text-muted-foreground'>
            Đã có tài khoản?{' '}
            <a
              href='/sign-in'
              className='rounded-xs font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'
            >
              Đăng nhập
            </a>
          </p>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
