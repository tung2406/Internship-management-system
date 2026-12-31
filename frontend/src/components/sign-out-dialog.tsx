import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { logoutApi } from '@/lib/api-client'

interface SignOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  redirectTo?: '/' | '/forgot-password'
}

export function SignOutDialog({
  open,
  onOpenChange,
  redirectTo = '/',
}: SignOutDialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: logoutApi,
    networkMode: 'always',
    onError: () =>
      toast.error(
        'Đã đăng xuất trên thiết bị này nhưng chưa xác nhận được với máy chủ.'
      ),
    onSettled: () => {
      queryClient.clear()
      navigate({ to: redirectTo, replace: true })
    },
  })

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='Đăng xuất'
      desc='Bạn có chắc chắn muốn đăng xuất? Bạn sẽ cần đăng nhập lại để truy cập tài khoản.'
      confirmText='Đăng xuất'
      destructive
      isLoading={isPending}
      handleConfirm={() => mutate()}
      className='sm:max-w-sm'
    />
  )
}
