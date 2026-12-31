import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Laptop, Moon, Sun, User } from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { useDashboardRole } from '@/stores/auth-store'
import { ROLE_NAV_ITEMS } from './layout/data/sidebar-data'
import { ScrollArea } from './ui/scroll-area'

export function CommandMenu() {
  const navigate = useNavigate()
  const role = useDashboardRole()
  const navItems = role ? ROLE_NAV_ITEMS[role] : []
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='Nhập lệnh hoặc tìm kiếm...' />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>Không tìm thấy kết quả.</CommandEmpty>
          <CommandGroup heading='Trang'>
            {navItems.map(({ id, title, to, icon: Icon }) =>
              to ? (
                <CommandItem
                  key={id}
                  value={title}
                  onSelect={() => runCommand(() => navigate({ to }))}
                >
                  <Icon />
                  {title}
                </CommandItem>
              ) : null
            )}
            <CommandItem
              onSelect={() => runCommand(() => navigate({ to: '/profile' }))}
            >
              <User />
              Hồ sơ cá nhân
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading='Giao diện'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun /> <span>Sáng</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='scale-90' />
              <span>Tối</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop />
              <span>Hệ thống</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
