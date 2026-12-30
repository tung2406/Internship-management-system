import { Link } from '@tanstack/react-router'
import { ChevronsUpDown } from 'lucide-react'
import { sidebarData } from '@/components/layout/data/sidebar-data'
import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import useDialogState from '@/hooks/use-dialog-state'

type ProfileDropdownProps = {
  variant?: 'compact' | 'expanded'
}

export function ProfileDropdown({ variant = 'compact' }: ProfileDropdownProps) {
  const [open, setOpen] = useDialogState()
  const { user } = sidebarData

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
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className='rounded-lg'>SN</AvatarFallback>
              </Avatar>
              <div className='hidden flex-col leading-tight sm:flex'>
                <span className='truncate text-sm font-semibold'>
                  {user.name}
                </span>
                <span className='truncate text-xs font-normal text-muted-foreground'>
                  {user.email}
                </span>
              </div>
              <ChevronsUpDown className='hidden size-4 text-muted-foreground sm:block' />
            </Button>
          ) : (
            <Button variant='ghost' className='relative h-8 w-8 rounded-full'>
              <Avatar className='h-8 w-8'>
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback>SN</AvatarFallback>
              </Avatar>
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5'>
              <p className='text-sm leading-none font-medium'>{user.name}</p>
              <p className='text-xs leading-none text-muted-foreground'>
                {user.email}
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
