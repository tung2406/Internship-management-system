import { Link } from '@tanstack/react-router'
import { ChevronsUpDown } from 'lucide-react'
import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getProfileInitials, useMyProfile } from '@/features/profile/api'
import useDialogState from '@/hooks/use-dialog-state'
import { useAuthStore } from '@/stores/auth-store'

type ProfileDropdownProps = {
  variant?: 'compact' | 'expanded'
}

export function ProfileDropdown({ variant = 'compact' }: ProfileDropdownProps) {
  const [open, setOpen] = useDialogState()
  const authEmail = useAuthStore(s => s.auth.user?.email ?? '')
  const { data: profile } = useMyProfile()

  const displayName = profile?.fullName || authEmail || 'Tài khoản'
  const displayEmail = profile?.email || authEmail
  const initials = getProfileInitials(profile?.fullName || authEmail)

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          {variant === 'expanded' ? (
            <Button
              variant='ghost'
              className='h-10 gap-2.5 rounded-lg border bg-muted/25 px-2 text-start'
            >
              <Avatar className='h-8 w-8 rounded-lg'>
                <AvatarFallback className='rounded-lg bg-brand/15 font-semibold text-brand-strong'>
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className='hidden flex-col leading-tight sm:flex'>
                <span className='truncate text-sm font-semibold'>
                  {displayName}
                </span>
                <span className='truncate text-xs font-normal text-muted-foreground'>
                  {displayEmail}
                </span>
              </div>
              <ChevronsUpDown className='hidden size-4 text-muted-foreground sm:block' />
            </Button>
          ) : (
            <Button variant='ghost' className='relative h-8 w-8 rounded-full'>
              <Avatar className='h-8 w-8'>
                <AvatarFallback className='bg-brand/15 font-semibold text-brand-strong'>
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5'>
              <p className='text-sm leading-none font-medium'>{displayName}</p>
              <p className='text-xs leading-none text-muted-foreground'>
                {displayEmail}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link to='/profile'>Hồ sơ</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to='/'>Thanh toán</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to='/'>Cài đặt</Link>
            </DropdownMenuItem>
            <DropdownMenuItem>Nhóm mới</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={() => setOpen(true)}>
            Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
