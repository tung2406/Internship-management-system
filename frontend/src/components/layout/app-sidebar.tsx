import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { LogOut, Moon, Settings, Sun } from 'lucide-react'
import { ROLE_NAV_ITEMS } from '@/components/layout/data/sidebar-data'
import { EffectsSettingsPanel } from '@/components/effects-settings-popover'
import { SignOutDialog } from '@/components/sign-out-dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { Switch } from '@/components/ui/switch'
import { useLayout } from '@/context/layout-provider'
import { useTheme } from '@/context/theme-provider'
import useDialogState from '@/hooks/use-dialog-state'
import type { DashboardRole } from '@/lib/auth-session'
import {
  animateRouteExit,
  clearRouteTransitionState,
  scheduleRouteEnter,
} from '@/lib/route-transition'
import { toggleThemeWithRipple } from '@/lib/theme-transition'
import {
  getUiEffectsPrefs,
  setUiEffectsPrefs,
  type UiEffectsPrefs,
} from '@/lib/ui-effects'
import { cn } from '@/lib/utils'
import { useDashboardRole } from '@/stores/auth-store'

const COLLAPSED_ICON_ZOOM_CLASS =
  'transition-transform duration-200 group-data-[collapsible=icon]:group-hover/menu-button:scale-120'

const MENU_BUTTON_HEIGHT_CLASS =
  'h-11 group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0!'

// Persist last pill position across route layouts so navigating between /dashboard, /hr/*, /admin/*, /departments still glides smoothly
const SIDEBAR_PILL_KEY = 'edunera-sidebar-pill'

type SidebarPillSnapshot = {
  role: DashboardRole | null
  index: number
  top: number
  height: number
}

function readLastSidebarPill(): SidebarPillSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(SIDEBAR_PILL_KEY)
    return raw ? (JSON.parse(raw) as SidebarPillSnapshot) : null
  } catch {
    return null
  }
}

function writeLastSidebarPill(snapshot: SidebarPillSnapshot | null) {
  try {
    if (!snapshot) {
      window.sessionStorage.removeItem(SIDEBAR_PILL_KEY)
    } else {
      window.sessionStorage.setItem(SIDEBAR_PILL_KEY, JSON.stringify(snapshot))
    }
  } catch {
    // ignore storage errors
  }
}

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { state: sidebarState, setOpenMobile } = useSidebar()
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const [signOutOpen, setSignOutOpen] = useDialogState()
  const [effectsPrefs, setEffectsPrefs] = useState(() => getUiEffectsPrefs())
  const pathname = useLocation({ select: location => location.pathname })
  const navigate = useNavigate()
  const role = useDashboardRole()
  const navItems = role ? ROLE_NAV_ITEMS[role] : []

  const updateEffects = (patch: Partial<UiEffectsPrefs>) => {
    setEffectsPrefs(setUiEffectsPrefs(patch))
  }

  const activeIndex = navItems.findIndex(item => item.to === pathname)

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  const menuRef = useRef<HTMLUListElement | null>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const pillRef = useRef<HTMLDivElement | null>(null)
  const hoverPillRef = useRef<HTMLDivElement | null>(null)
  const prevHoverIndexRef = useRef<number | null>(null)
  const prevIndexRef = useRef<number | null>(null)
  const prevTopRef = useRef<number | null>(null)
  const hasHydratedPillRef = useRef(false)
  const isAnimatingRef = useRef(false)
  const prevRoleRef = useRef(role)

  // Slide single hover background pill smoothly between sidebar items
  useEffect(() => {
    const hoverPill = hoverPillRef.current
    if (!hoverPill) return

    const prevHover = prevHoverIndexRef.current
    prevHoverIndexRef.current = hoveredIndex

    if (hoveredIndex === null || hoveredIndex === activeIndex) {
      hoverPill.style.opacity = '0'
      return
    }

    const targetEl = itemRefs.current[hoveredIndex]
    if (!targetEl) {
      hoverPill.style.opacity = '0'
      return
    }

    const toTop = targetEl.offsetTop
    const toHeight = targetEl.offsetHeight
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    // First entry into the sidebar: jump straight to target then fade in
    if (prevHover === null || prevHover === activeIndex || prefersReducedMotion) {
      hoverPill.style.transition = 'opacity 140ms ease'
      hoverPill.style.height = `${toHeight}px`
      hoverPill.style.transform = `translateY(${toTop}px)`
      hoverPill.style.opacity = '1'
      return
    }

    // Moving between items: GPU-composited glide via transform (no top/height layout repaint)
    const hoverGlide = getUiEffectsPrefs().sidebarHoverGlideEnabled
    hoverPill.style.transition = hoverGlide
      ? 'transform 150ms ease-in-out, opacity 100ms ease'
      : 'opacity 100ms ease'
    hoverPill.style.height = `${toHeight}px`
    hoverPill.style.transform = `translateY(${toTop}px)`
    hoverPill.style.opacity = '1'
  }, [hoveredIndex, activeIndex])

  // Play pure diagonal fade-in (top-left -> bottom-right) only once per page reload
  useEffect(() => {
    const root = document.documentElement
    // Cancel pending unmount flag if this is React StrictMode's immediate remount
    const pendingFlag = root.getAttribute('data-shell-animated')
    if (pendingFlag === 'true') return

    let timer: number | null = null
    let observer: MutationObserver | null = null
    let completed = false

    const applyDiagonalFade = () => {
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      const elements = document.querySelectorAll<HTMLElement>(
        '.animate-stagger-in'
      )
      elements.forEach(el => {
        const rect = el.getBoundingClientRect()
        const normX = Math.min(1, Math.max(0, rect.left / vw))
        const normY = Math.min(1, Math.max(0, rect.top / vh))
        // Diagonal sweep from top-left (0ms) to bottom-right (~520ms)
        const delayMs = Math.round((normX * 0.5 + normY * 0.5) * 520)
        el.style.animationDelay = `${delayMs}ms`
      })
    }

    const markAfterStagger = () => {
      if (!getUiEffectsPrefs().diagonalFadeEnabled) {
        completed = true
        root.setAttribute('data-shell-animated', 'true')
        return
      }
      applyDiagonalFade()
      timer = window.setTimeout(() => {
        completed = true
        root.setAttribute('data-shell-animated', 'true')
      }, 1050)
    }

    if (root.getAttribute('data-intro-playing') === 'true') {
      observer = new MutationObserver(() => {
        if (root.getAttribute('data-intro-playing') !== 'true') {
          observer?.disconnect()
          markAfterStagger()
        }
      })
      observer.observe(root, {
        attributes: true,
        attributeFilter: ['data-intro-playing'],
      })
    } else {
      markAfterStagger()
    }

    return () => {
      observer?.disconnect()
      if (timer !== null) window.clearTimeout(timer)
      // Only lock shell animation off after it actually played (avoids React
      // StrictMode's immediate unmount killing the initial sidebar fade-in)
      if (completed) {
        root.setAttribute('data-shell-animated', 'true')
      }
    }
  }, [])

  useEffect(() => {
    const pill = pillRef.current
    const menu = menuRef.current
    if (!pill || !menu) return

    if (!hasHydratedPillRef.current) {
      hasHydratedPillRef.current = true
      const saved = readLastSidebarPill()
      if (saved && saved.role === role) {
        prevIndexRef.current = saved.index
        prevTopRef.current = saved.top
      }
    }

    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role
      prevIndexRef.current = null
      prevTopRef.current = null
    }

    if (activeIndex < 0) {
      prevIndexRef.current = null
      prevTopRef.current = null
      writeLastSidebarPill(null)
      pill.style.opacity = '0'
      return
    }

    const toEl = itemRefs.current[activeIndex]
    if (!toEl) return

    pill.style.opacity = '1'
    const toTop = toEl.offsetTop
    const itemH = toEl.offsetHeight
    const prevIndex = prevIndexRef.current
    const prevTop =
      prevIndex !== null && prevIndex >= 0
        ? (itemRefs.current[prevIndex]?.offsetTop ?? prevTopRef.current)
        : null

    prevIndexRef.current = activeIndex
    prevTopRef.current = toTop

    // Defer persisting the new position so React StrictMode's double-mount in dev
    // does not overwrite the previous index before the real glide animation starts.
    const commitTimer = window.setTimeout(() => {
      writeLastSidebarPill({ role, index: activeIndex, top: toTop, height: itemH })
    }, 0)

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches

    // First render, disabled setting, or reduced motion: snap directly without animating
    if (
      !getUiEffectsPrefs().sidebarActiveGlideEnabled ||
      prevIndex === null ||
      prevIndex < 0 ||
      prevTop === null ||
      prevIndex === activeIndex ||
      prefersReducedMotion
    ) {
      isAnimatingRef.current = false
      pill.style.height = `${itemH}px`
      pill.style.transform = `translateY(${toTop}px) scaleY(1)`
      return () => {
        window.clearTimeout(commitTimer)
        hasHydratedPillRef.current = false
      }
    }

    const fromTop = prevTop
    const distance = Math.abs(toTop - fromTop)
    const steps = Math.abs(activeIndex - prevIndex)
    const goingDown = activeIndex > prevIndex

    // Stretch peaks at 1.7x (gently scales for long jumps), clamped to travel span
    const stretchFactor = 1.7 + Math.min(0.6, Math.max(0, steps - 1) * 0.08)
    const stretchH = Math.min(distance + itemH, itemH * stretchFactor)
    const midScale = stretchH / Math.max(1, itemH)
    const midTop = goingDown
      ? fromTop + distance * 0.25
      : fromTop + itemH - distance * 0.25 - stretchH

    // Distance-aware duration keeps perceived velocity consistent for short & long jumps
    const duration = Math.min(680, Math.max(320, 240 + distance * 0.65))

    pill.style.height = `${itemH}px`
    // GPU-composited transform keyframes (translateY + scaleY) avoid layout repaints
    const keyframes: Keyframe[] = [
      {
        transform: `translateY(${fromTop}px) scaleY(1)`,
        offset: 0,
        easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
      },
      {
        transform: `translateY(${midTop}px) scaleY(${midScale})`,
        offset: 0.38,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      {
        transform: `translateY(${toTop}px) scaleY(1)`,
        offset: 1,
      },
    ]

    isAnimatingRef.current = true
    const animation = pill.animate(keyframes, {
      duration,
      fill: 'forwards',
    })

    animation.onfinish = () => {
      isAnimatingRef.current = false
      pill.style.height = `${itemH}px`
      pill.style.transform = `translateY(${toTop}px) scaleY(1)`
      animation.cancel()
    }

    return () => {
      window.clearTimeout(commitTimer)
      hasHydratedPillRef.current = false
      isAnimatingRef.current = false
      animation.cancel()
    }
  }, [activeIndex, role])

  // Re-align active pill immediately when sidebar collapses/expands or menu geometry changes
  const prevSidebarStateRef = useRef(sidebarState)
  useEffect(() => {
    const pill = pillRef.current
    const menu = menuRef.current
    if (!pill || !menu) return

    const syncPill = () => {
      if (isAnimatingRef.current) return
      if (activeIndex < 0) {
        pill.style.opacity = '0'
        return
      }
      const toEl = itemRefs.current[activeIndex]
      if (!toEl) return
      pill.style.opacity = '1'
      pill.style.height = `${toEl.offsetHeight}px`
      pill.style.transform = `translateY(${toEl.offsetTop}px) scaleY(1)`
    }

    let rafId = 0
    if (prevSidebarStateRef.current !== sidebarState) {
      prevSidebarStateRef.current = sidebarState
      syncPill()
      rafId = window.requestAnimationFrame(syncPill)
    }

    const observer = new ResizeObserver(syncPill)
    observer.observe(menu)
    const activeEl = itemRefs.current[activeIndex]
    if (activeEl) observer.observe(activeEl)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [sidebarState, activeIndex, role])

  return (
    <Sidebar
      collapsible={collapsible}
      variant={variant}
      style={{ '--sidebar-width-icon': '3.75rem' } as React.CSSProperties}
    >
      <SidebarHeader className='h-16 shrink-0 justify-center py-0'>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size='lg'
              asChild
              className='hover:bg-transparent active:bg-transparent group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center'
            >
              <Link
                to='/'
                data-brand-logo
                className='flex h-8 items-center justify-center'
              >
                {/* Full horizontal logo when expanded */}
                <img
                  src='/images/Simp_Edunera_Logo_256.svg'
                  alt='Edunera'
                  className='h-8 w-auto object-contain group-data-[collapsible=icon]:hidden dark:hidden'
                />
                <img
                  src='/images/Simp_Edunera_Logo_256_White.svg'
                  alt='Edunera'
                  className='hidden h-8 w-auto object-contain group-data-[collapsible=icon]:hidden dark:block dark:group-data-[collapsible=icon]:hidden'
                />
                {/* Compact icon mark when collapsed */}
                <img
                  src='/images/Sub_Edunera_Logo_32.svg'
                  alt='Edunera'
                  className='hidden size-8 object-contain transition-transform duration-200 group-data-[collapsible=icon]:block group-data-[collapsible=icon]:hover:scale-110 dark:hidden dark:group-data-[collapsible=icon]:hidden'
                />
                <img
                  src='/images/Sub_Edunera_Logo_32_White.svg'
                  alt='Edunera'
                  className='hidden size-8 object-contain transition-transform duration-200 group-data-[collapsible=icon]:hover:scale-110 dark:group-data-[collapsible=icon]:block'
                />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu
            ref={menuRef}
            className='relative'
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Sliding hover indicator pill */}
            <div
              ref={hoverPillRef}
              aria-hidden='true'
              style={{ opacity: 0 }}
              className='pointer-events-none absolute inset-x-0 top-0 z-0 origin-top rounded-md bg-sidebar-accent will-change-transform dark:bg-accent/60'
            />
            {/* Elastic sliding active indicator pill */}
            <div
              ref={pillRef}
              aria-hidden='true'
              className='pointer-events-none absolute inset-x-0 top-0 z-0 origin-top rounded-md bg-brand/15 will-change-transform dark:bg-brand/20'
            />

            {navItems.map((item, idx) => {
              const Icon = item.icon
              const isActive = idx === activeIndex
              const prevGroup = idx > 0 ? navItems[idx - 1].group : undefined
              const showGroupLabel = item.group && item.group !== prevGroup

              const content = (
                <>
                  <Icon className={COLLAPSED_ICON_ZOOM_CLASS} />
                  <span className='flex-1 truncate group-data-[collapsible=icon]:hidden'>
                    {item.title}
                  </span>
                  {item.badge !== undefined && (
                    <span className='ms-auto inline-flex min-w-5 items-center justify-center rounded-full bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-brand-strong group-data-[collapsible=icon]:hidden'>
                      {item.badge}
                    </span>
                  )}
                </>
              )

              return (
                <Fragment key={`${role}-${item.id}`}>
                  {showGroupLabel && (
                    <li
                      aria-hidden='true'
                      className={cn(
                        'relative z-10 px-2 pb-1 text-[11px] font-medium text-muted-foreground group-data-[collapsible=icon]:hidden',
                        idx > 0 ? 'pt-3' : 'pt-1'
                      )}
                    >
                      {item.group}
                    </li>
                  )}
                  <SidebarMenuItem
                    ref={el => {
                      itemRefs.current[idx] = el
                    }}
                    title={item.to ? undefined : item.title + ' (đang phát triển)'}
                    onMouseEnter={() => setHoveredIndex(item.to ? idx : null)}
                    className='animate-stagger-in relative z-10'
                    style={{ '--stagger': idx + 1 } as React.CSSProperties}
                  >
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      tooltip={item.title}
                      className={cn(
                        MENU_BUTTON_HEIGHT_CLASS,
                        'transition-colors hover:bg-transparent active:bg-transparent data-[active=true]:bg-transparent data-[active=true]:hover:bg-transparent',
                        isActive &&
                          'font-medium text-brand-strong data-[active=true]:text-brand-strong'
                      )}
                    >
                      {item.to ? (
                        <Link
                          to={item.to}
                          onClick={event => {
                            setOpenMobile(false)
                            if (
                              event.defaultPrevented ||
                              event.metaKey ||
                              event.ctrlKey ||
                              event.shiftKey ||
                              event.altKey ||
                              event.button !== 0 ||
                              item.to === pathname
                            ) {
                              return
                            }
                            const to = item.to
                            if (!to) return
                            event.preventDefault()
                            const direction =
                              activeIndex >= 0 && idx < activeIndex
                                ? 'up'
                                : 'down'
                            void animateRouteExit(direction).then(
                              async prevMain => {
                                try {
                                  await navigate({ to })
                                  scheduleRouteEnter(direction, prevMain)
                                } catch {
                                  clearRouteTransitionState()
                                }
                              }
                            )
                          }}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button type='button' disabled>
                          {content}
                          <span className='sr-only'>Đang phát triển</span>
                        </button>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </Fragment>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem
            className='animate-stagger-in'
            style={{ '--stagger': navItems.length + 1 } as React.CSSProperties}
          >
            <Popover>
              <PopoverTrigger asChild>
                <SidebarMenuButton
                  tooltip='Cài đặt'
                  className={MENU_BUTTON_HEIGHT_CLASS}
                >
                  <Settings className={COLLAPSED_ICON_ZOOM_CLASS} />
                  <span className='group-data-[collapsible=icon]:hidden'>
                    Cài đặt
                  </span>
                </SidebarMenuButton>
              </PopoverTrigger>
              <PopoverContent
                side='right'
                align='end'
                className='w-72 overflow-visible p-4'
              >
                <EffectsSettingsPanel
                  prefs={effectsPrefs}
                  onUpdate={updateEffects}
                />
              </PopoverContent>
            </Popover>
          </SidebarMenuItem>

          <SidebarMenuItem
            className='animate-stagger-in relative'
            style={
              { '--stagger': navItems.length + 2 } as React.CSSProperties
            }
          >
            <SidebarMenuButton
              tooltip={isDark ? 'Chế độ sáng' : 'Chế độ tối'}
              onClick={event => toggleThemeWithRipple(event, isDark, setTheme)}
              className={cn(
                MENU_BUTTON_HEIGHT_CLASS,
                'pe-12 group-data-[collapsible=icon]:pe-0!'
              )}
            >
              {isDark ? (
                <Sun className={COLLAPSED_ICON_ZOOM_CLASS} />
              ) : (
                <Moon className={COLLAPSED_ICON_ZOOM_CLASS} />
              )}
              <span className='group-data-[collapsible=icon]:hidden'>
                {isDark ? 'Chế độ sáng' : 'Chế độ tối'}
              </span>
            </SidebarMenuButton>
            <Switch
              checked={isDark}
              onClick={event => {
                event.preventDefault()
                toggleThemeWithRipple(event, isDark, setTheme)
              }}
              aria-label='Bật/tắt chế độ tối'
              className='absolute inset-e-2 top-1/2 -translate-y-1/2 group-data-[collapsible=icon]:hidden'
            />
          </SidebarMenuItem>
          <SidebarMenuItem
            className='animate-stagger-in'
            style={
              { '--stagger': navItems.length + 3 } as React.CSSProperties
            }
          >
            <SidebarMenuButton
              tooltip='Đăng xuất'
              onClick={() => setSignOutOpen(true)}
              className={cn(
                MENU_BUTTON_HEIGHT_CLASS,
                'text-destructive hover:bg-destructive/10 hover:text-destructive'
              )}
            >
              <LogOut className={COLLAPSED_ICON_ZOOM_CLASS} />
              <span className='group-data-[collapsible=icon]:hidden'>
                Đăng xuất
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
      <SignOutDialog open={!!signOutOpen} onOpenChange={setSignOutOpen} />
    </Sidebar>
  )
}
