import { useState } from 'react'
import { Check, Globe } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

type AppLanguage = 'vi' | 'en'

const LANGUAGE_STORAGE_KEY = 'edunera-language'

const LANGUAGE_OPTIONS: {
  code: AppLanguage
  label: string
  nativeName: string
  description: string
}[] = [
  {
    code: 'vi',
    label: 'VI',
    nativeName: 'Tiếng Việt',
    description: 'Ngôn ngữ mặc định của hệ thống Edunera.',
  },
  {
    code: 'en',
    label: 'EN',
    nativeName: 'English',
    description: 'Display interface in English (sẽ áp dụng khi tích hợp i18n).',
  },
]

function readSavedLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'vi'
  const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
  return saved === 'en' ? 'en' : 'vi'
}

export function LanguageSection() {
  const [selected, setSelected] = useState<AppLanguage>(() =>
    readSavedLanguage()
  )
  const [savedLang, setSavedLang] = useState<AppLanguage>(() =>
    readSavedLanguage()
  )

  const handleSave = () => {
    // shortcut: mới lưu lựa chọn ngôn ngữ vào localStorage; gắn i18next/react-intl khi cần dịch toàn bộ giao diện
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, selected)
    setSavedLang(selected)
    const option = LANGUAGE_OPTIONS.find(o => o.code === selected)
    toast.success(`Đã lưu ngôn ngữ hiển thị: ${option?.nativeName ?? selected}.`)
  }

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Globe className='size-5 text-brand-strong' />
          Ngôn ngữ
        </CardTitle>
        <CardDescription>
          Chọn ngôn ngữ hiển thị ưu tiên cho tài khoản của bạn.
        </CardDescription>
      </CardHeader>

      <CardContent className='grid gap-4 sm:grid-cols-2'>
        {LANGUAGE_OPTIONS.map(option => {
          const isSelected = selected === option.code
          return (
            <button
              key={option.code}
              type='button'
              onClick={() => setSelected(option.code)}
              aria-pressed={isSelected}
              className={cn(
                'flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-4 text-start transition-colors',
                isSelected
                  ? 'border-brand-strong bg-brand/10 dark:bg-brand/15'
                  : 'border-border bg-card hover:bg-muted/50'
              )}
            >
              <div className='space-y-1'>
                <div className='flex items-center gap-2'>
                  <span className='inline-flex items-center rounded-sm bg-muted px-2 py-0.5 text-xs font-semibold text-foreground'>
                    {option.label}
                  </span>
                  <span className='text-sm font-semibold text-foreground'>
                    {option.nativeName}
                  </span>
                </div>
                <p className='text-xs text-muted-foreground'>
                  {option.description}
                </p>
              </div>
              <span
                className={cn(
                  'mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border',
                  isSelected
                    ? 'border-brand-strong bg-brand-strong text-brand-foreground'
                    : 'border-border'
                )}
              >
                {isSelected && <Check className='size-3' />}
              </span>
            </button>
          )
        })}
      </CardContent>

      <CardFooter className='justify-end gap-2 border-t pt-6'>
        <Button
          type='button'
          disabled={selected === savedLang}
          onClick={handleSave}
          className='bg-brand-strong text-brand-foreground hover:bg-brand-strong-hover'
        >
          Lưu ngôn ngữ
        </Button>
      </CardFooter>
    </Card>
  )
}
