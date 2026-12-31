import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BrandLoader } from '@/components/ui/brand-loader'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import type { ThemeTransitionMode, UiEffectsPrefs } from '@/lib/ui-effects'
import { cn } from '@/lib/utils'

type EffectDemoId =
  | 'splashEnabled'
  | 'diagonalFadeEnabled'
  | 'routeTransitionEnabled'
  | 'sidebarHoverGlideEnabled'
  | 'sidebarActiveGlideEnabled'
  | 'themeTransitionMode'

const EFFECT_META: Record<
  EffectDemoId,
  { title: string; description: string }
> = {
  splashEnabled: {
    title: 'Hiệu ứng tải trang',
    description: 'Logo 5 ô vuông lật, nhún nhẹ rồi bay về góc khi F5.',
  },
  diagonalFadeEnabled: {
    title: 'Fade chéo mở trang',
    description: 'Các khối mờ hiện dần từ góc trên-trái xuống dưới-phải.',
  },
  routeTransitionEnabled: {
    title: 'Chuyển trang theo hướng',
    description: 'Nội dung trượt lên/xuống theo vị trí tab trên sidebar.',
  },
  sidebarHoverGlideEnabled: {
    title: 'Hover lướt trên sidebar',
    description: 'Nền xám trượt mượt đuổi theo chuột giữa các mục menu.',
  },
  sidebarActiveGlideEnabled: {
    title: 'Nền chọn lướt đàn hồi',
    description: 'Nền xanh co giãn trượt mượt sang mục vừa chọn.',
  },
  themeTransitionMode: {
    title: 'Hiệu ứng đổi giao diện',
    description: 'Chọn kiểu loang tròn từ nút bấm hoặc mờ chuyển cảnh.',
  },
}

function EffectDemoCanvas({
  id,
  themeMode,
}: {
  id: EffectDemoId
  themeMode: ThemeTransitionMode
}) {
  if (id === 'splashEnabled') {
    return (
      <div className='flex h-20 items-center justify-center rounded-md bg-gradient-to-br from-brand/20 via-background to-brand/30'>
        <BrandLoader decorative className='size-10 text-brand-strong' />
      </div>
    )
  }

  if (id === 'diagonalFadeEnabled') {
    return (
      <div className='grid h-20 grid-cols-3 gap-1.5 rounded-md bg-muted/40 p-2'>
        {[0, 1, 2, 1, 2, 3].map((step, i) => (
          <div
            key={i}
            className='animate-demo-fade rounded bg-brand/35'
            style={{ animationDelay: `${step * 180}ms` }}
          />
        ))}
      </div>
    )
  }

  if (id === 'routeTransitionEnabled') {
    return (
      <div className='flex h-20 flex-col justify-center gap-1.5 overflow-hidden rounded-md bg-muted/40 p-2.5'>
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className='animate-demo-route h-3 rounded bg-brand/45'
            style={{ animationDelay: `${i * 120}ms` }}
          />
        ))}
      </div>
    )
  }

  if (id === 'sidebarHoverGlideEnabled') {
    return (
      <div className='relative flex h-20 flex-col justify-between overflow-hidden rounded-md bg-muted/40 p-2'>
        <div className='animate-demo-hover-pill absolute inset-x-2 top-2 h-4 rounded bg-foreground/15' />
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 text-muted-foreground'>
          Dashboard
        </div>
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 text-muted-foreground'>
          Chương trình
        </div>
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 text-muted-foreground'>
          Phòng ban
        </div>
      </div>
    )
  }

  if (id === 'sidebarActiveGlideEnabled') {
    return (
      <div className='relative flex h-20 flex-col justify-between overflow-hidden rounded-md bg-muted/40 p-2'>
        <div className='animate-demo-active-pill absolute inset-x-2 top-2 h-4 rounded bg-brand/30' />
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 font-medium text-brand-strong'>
          Dashboard
        </div>
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 text-muted-foreground'>
          Chương trình
        </div>
        <div className='relative z-10 h-4 rounded px-1.5 text-[9px] leading-4 text-muted-foreground'>
          Phòng ban
        </div>
      </div>
    )
  }

  return (
    <div className='relative flex h-20 items-center justify-center overflow-hidden rounded-md border bg-background'>
      {themeMode === 'splash' ? (
        <div className='animate-demo-theme-splash size-6 rounded-full bg-slate-900 dark:bg-sky-300' />
      ) : (
        <div className='animate-demo-theme-fade absolute inset-0 bg-slate-900/80 dark:bg-sky-200/80' />
      )}
      <span className='relative z-10 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium'>
        {themeMode === 'splash' ? 'Loang tròn' : 'Mờ chuyển cảnh'}
      </span>
    </div>
  )
}

function EffectRow({
  id,
  activeDemo,
  onHoverDemo,
  onToggleDemo,
  children,
}: {
  id: EffectDemoId
  activeDemo: EffectDemoId | null
  onHoverDemo: (id: EffectDemoId | null) => void
  onToggleDemo: (id: EffectDemoId) => void
  children: ReactNode
}) {
  const meta = EFFECT_META[id]
  const isOpen = activeDemo === id

  return (
    <div className='relative flex items-center justify-between gap-2'>
      <div className='flex min-w-0 items-center gap-1.5'>
        <Label htmlFor={`effect-${id}`} className='truncate text-xs font-medium'>
          {meta.title}
        </Label>
        <button
          type='button'
          aria-label={`Xem demo ${meta.title}`}
          aria-expanded={isOpen}
          onClick={() => onToggleDemo(id)}
          onMouseEnter={() => onHoverDemo(id)}
          onMouseLeave={() => onHoverDemo(null)}
          onFocus={() => onHoverDemo(id)}
          onBlur={() => onHoverDemo(null)}
          className={cn(
            'relative inline-flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold leading-none transition-colors before:absolute before:-inset-2 before:content-[""]',
            isOpen
              ? 'border-brand-strong bg-brand/15 text-brand-strong'
              : 'border-muted-foreground/40 text-muted-foreground hover:border-brand-strong hover:text-brand-strong'
          )}
        >
          !
        </button>
      </div>
      {children}
    </div>
  )
}

export function EffectsSettingsPanel({
  prefs,
  onUpdate,
}: {
  prefs: UiEffectsPrefs
  onUpdate: (patch: Partial<UiEffectsPrefs>) => void
}) {
  const [hoveredDemo, setHoveredDemo] = useState<EffectDemoId | null>(null)
  const [pinnedDemo, setPinnedDemo] = useState<EffectDemoId | null>(null)
  const [toggledDemo, setToggledDemo] = useState<EffectDemoId | null>(null)
  const timerRef = useRef<number | null>(null)

  const activeDemo = hoveredDemo ?? pinnedDemo ?? toggledDemo

  const handleToggleDemo = (id: EffectDemoId) => {
    setPinnedDemo(prev => (prev === id ? null : id))
  }

  const showTempDemo = (id: EffectDemoId) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    setToggledDemo(id)
    timerRef.current = window.setTimeout(() => {
      setToggledDemo(prev => (prev === id ? null : prev))
    }, 2400)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const toggleEffect = (
    key: Exclude<EffectDemoId, 'themeTransitionMode'>,
    checked: boolean
  ) => {
    onUpdate({ [key]: checked })
    if (checked) showTempDemo(key)
    else if (toggledDemo === key) setToggledDemo(null)
  }

  const switchItems: Exclude<EffectDemoId, 'themeTransitionMode'>[] = [
    'splashEnabled',
    'diagonalFadeEnabled',
    'routeTransitionEnabled',
    'sidebarHoverGlideEnabled',
    'sidebarActiveGlideEnabled',
  ]

  return (
    <div className='relative'>
      <div className='space-y-3'>
        <div className='flex items-center justify-between'>
          <p className='text-sm font-semibold'>Cài đặt hiệu ứng</p>
          <span className='text-[10px] text-muted-foreground'>Hover ! để xem</span>
        </div>

        <div className='space-y-2.5'>
          {switchItems.map(key => (
            <EffectRow
              key={key}
              id={key}
              activeDemo={activeDemo}
              onHoverDemo={setHoveredDemo}
              onToggleDemo={handleToggleDemo}
            >
              <Switch
                id={`effect-${key}`}
                checked={prefs[key]}
                onCheckedChange={checked => toggleEffect(key, checked)}
              />
            </EffectRow>
          ))}

          <div className='space-y-1.5 border-t pt-2.5'>
            <EffectRow
              id='themeTransitionMode'
              activeDemo={activeDemo}
              onHoverDemo={setHoveredDemo}
              onToggleDemo={handleToggleDemo}
            >
              <span className='sr-only'>Chọn kiểu đổi giao diện</span>
            </EffectRow>
            <Select
              value={prefs.themeTransitionMode}
              onValueChange={val => {
                onUpdate({ themeTransitionMode: val as ThemeTransitionMode })
                showTempDemo('themeTransitionMode')
              }}
            >
              <SelectTrigger
                id='effect-themeTransitionMode'
                className='h-8 w-full text-xs'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='splash' className='text-xs'>
                  Loang tròn
                </SelectItem>
                <SelectItem value='fade' className='text-xs'>
                  Fade chuyển cảnh
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {activeDemo && (
        <div
          role='status'
          className='pointer-events-none absolute -top-2 end-0 z-[120] w-60 -translate-y-full space-y-2 rounded-lg border bg-popover p-3 text-popover-foreground shadow-lg md:top-auto md:end-auto md:bottom-0 md:left-full md:ms-5 md:translate-y-0'
        >
          <div className='space-y-0.5'>
            <p className='text-xs font-semibold'>
              {EFFECT_META[activeDemo].title}
            </p>
            <p className='text-[11px] leading-snug text-muted-foreground'>
              {EFFECT_META[activeDemo].description}
            </p>
          </div>
          <EffectDemoCanvas
            id={activeDemo}
            themeMode={prefs.themeTransitionMode}
          />
        </div>
      )}
    </div>
  )
}
