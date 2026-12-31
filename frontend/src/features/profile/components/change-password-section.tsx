import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { SignOutDialog } from '@/components/sign-out-dialog'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function ChangePasswordSection() {
  const [confirming, setConfirming] = useState(false)

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <ShieldCheck className='size-5 text-brand-strong' />
          Đổi mật khẩu
        </CardTitle>
        <CardDescription>
          Đăng xuất rồi nhập email của bạn để nhận mã OTP. Khi đặt lại mật khẩu
          thành công, bạn sẽ cần đăng nhập lại trên tất cả thiết bị.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={() => setConfirming(true)}>
          Đăng xuất và đặt lại mật khẩu
        </Button>
        <SignOutDialog
          open={confirming}
          onOpenChange={setConfirming}
          redirectTo='/forgot-password'
        />
      </CardContent>
    </Card>
  )
}
