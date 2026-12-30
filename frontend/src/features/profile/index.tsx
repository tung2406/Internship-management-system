import { Globe, KeyRound, User } from 'lucide-react'
import { HeaderActions } from '@/components/header-actions'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChangePasswordSection } from './components/change-password-section'
import { LanguageSection } from './components/language-section'
import { PersonalInfoSection } from './components/personal-info-section'

export function ProfilePage() {
  return (
    <>
      <Header fixed>
        <div className='ms-auto flex items-center gap-3'>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 1 } as React.CSSProperties}
          >
            <Search />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 2 } as React.CSSProperties}
          >
            <HeaderActions />
          </div>
          <div
            className='animate-stagger-in'
            style={{ '--stagger': 3 } as React.CSSProperties}
          >
            <ProfileDropdown variant='expanded' />
          </div>
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-6'>
        <div
          className='animate-stagger-in'
          style={{ '--stagger': 0 } as React.CSSProperties}
        >
          <h1 className='text-2xl font-bold tracking-tight'>Hồ sơ cá nhân</h1>
          <p className='text-sm text-muted-foreground'>
            Quản lý thông tin tài khoản, bảo mật mật khẩu và ngôn ngữ hiển thị.
          </p>
        </div>

        <Tabs
          defaultValue='info'
          className='animate-stagger-in flex flex-col gap-6 lg:flex-row lg:items-start'
          style={{ '--stagger': 1 } as React.CSSProperties}
        >
          <TabsList className='flex h-auto w-full flex-row justify-start gap-1 overflow-x-auto bg-transparent p-0 lg:w-56 lg:shrink-0 lg:flex-col'>
            <TabsTrigger
              value='info'
              className='w-fit justify-start gap-2 rounded-md px-3 py-2 text-sm data-[state=active]:bg-brand/15 data-[state=active]:text-brand-strong data-[state=active]:shadow-none lg:w-full dark:data-[state=active]:bg-brand/20'
            >
              <User className='size-4' />
              Thông tin cá nhân
            </TabsTrigger>
            <TabsTrigger
              value='password'
              className='w-fit justify-start gap-2 rounded-md px-3 py-2 text-sm data-[state=active]:bg-brand/15 data-[state=active]:text-brand-strong data-[state=active]:shadow-none lg:w-full dark:data-[state=active]:bg-brand/20'
            >
              <KeyRound className='size-4' />
              Đổi mật khẩu
            </TabsTrigger>
            <TabsTrigger
              value='language'
              className='w-fit justify-start gap-2 rounded-md px-3 py-2 text-sm data-[state=active]:bg-brand/15 data-[state=active]:text-brand-strong data-[state=active]:shadow-none lg:w-full dark:data-[state=active]:bg-brand/20'
            >
              <Globe className='size-4' />
              Ngôn ngữ
            </TabsTrigger>
          </TabsList>

          <div className='min-w-0 flex-1'>
            <TabsContent value='info' className='mt-0'>
              <PersonalInfoSection />
            </TabsContent>
            <TabsContent value='password' className='mt-0'>
              <ChangePasswordSection />
            </TabsContent>
            <TabsContent value='language' className='mt-0'>
              <LanguageSection />
            </TabsContent>
          </div>
        </Tabs>
      </Main>
    </>
  )
}
