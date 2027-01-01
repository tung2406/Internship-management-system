import { useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronsUpDown } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { SignOutDialog } from '@/components/sign-out-dialog'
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
import { useMyProfile } from '@/features/profile/api'
import { MyAvatar } from '@/features/profile/components/my-avatar'
import useDialogState from '@/hooks/use-dialog-state'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

type ProfileDropdownProps = {
  variant?: 'compact' | 'expanded' | 'landing'
}

export function ProfileDropdown({ variant = 'compact' }: ProfileDropdownProps) {
  const isLanding = variant === 'landing'
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useDialogState<'settings' | 'sign-out'>()
  const authEmail = useAuthStore(s => s.auth.user?.email ?? '')
  const { data: profile } = useMyProfile()

  const displayName = profile?.fullName || authEmail || 'Tài khoản'
  const displayEmail = profile?.email || authEmail

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger ref={triggerRef} asChild>
          {variant !== 'compact' ? (
            <Button
              variant='ghost'
              aria-label={`Menu tài khoản của ${displayName}`}
              className={cn(
                'h-10 gap-2.5 rounded-lg border bg-muted/25 px-2 text-start',
                isLanding && 'max-w-72 min-w-0 shrink'
              )}
            >
              <MyAvatar
                profile={profile}
                fallbackName={authEmail}
                variant='expanded'
              />
              <div
                className={cn(
                  'min-w-0 flex-col leading-tight',
                  isLanding ? 'flex' : 'hidden sm:flex'
                )}
              >
                <span className='truncate text-sm font-semibold'>
                  {displayName}
                </span>
                <span className='hidden truncate text-xs font-normal text-muted-foreground sm:block'>
                  {displayEmail}
                </span>
              </div>
              <ChevronsUpDown className='hidden size-4 text-muted-foreground sm:block' />
            </Button>
          ) : (
            <Button
              variant='ghost'
              aria-label={`Menu tài khoản của ${displayName}`}
              className='relative h-8 w-8 rounded-full'
            >
              <MyAvatar
                profile={profile}
                fallbackName={authEmail}
                variant='compact'
              />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5 wrap-anywhere'>
              <p className='text-sm leading-none font-medium'>{displayName}</p>
              <p className='text-xs leading-none text-muted-foreground'>
                {displayEmail}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {isLanding ? (
            <DropdownMenuItem asChild>
              <Link to='/dashboard'>Vào Dashboard</Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to='/profile'>Hồ sơ</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog('settings')}>
                Cài đặt
              </DropdownMenuItem>
            </DropdownMenuGroup>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant='destructive'
            onSelect={() => setDialog('sign-out')}
          >
            Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {!isLanding && (
        <ConfigDrawer
          open={dialog === 'settings'}
          onOpenChange={open => setDialog(open ? 'settings' : null)}
          onCloseAutoFocus={event => {
            event.preventDefault()
            triggerRef.current?.focus()
          }}
        />
      )}
      <SignOutDialog
        open={dialog === 'sign-out'}
        onOpenChange={open => setDialog(open ? 'sign-out' : null)}
      />
    </>
  )
}
