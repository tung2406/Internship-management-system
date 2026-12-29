import { useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/context/theme-provider'
import { getUiEffectsPrefs } from '@/lib/ui-effects'
import { cn } from '@/lib/utils'

function buildOrganicBlobPath(seed: number): string {
  const points = 32
  const cx = 500
  const cy = 500
  const baseRadius = 350
  const f1 = 3 + (Math.floor(seed) % 2)
  const f2 = 5 + (Math.floor(seed * 1.3) % 3)
  const f3 = 8 + (Math.floor(seed * 1.7) % 4)
  const p1 = seed * 1.7
  const p2 = seed * 3.1
  const p3 = seed * 4.9

  const coords: { x: number; y: number }[] = []
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2
    const wave =
      Math.sin(angle * f1 + p1) * 68 +
      Math.sin(angle * f2 + p2) * 46 +
      Math.cos(angle * f3 + p3) * 28
    const r = baseRadius + wave
    coords.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    })
  }

  // Smooth closed quadratic Bezier curve through midpoints
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  })

  const start = mid(coords[points - 1], coords[0])
  let d = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)}`
  for (let i = 0; i < points; i++) {
    const curr = coords[i]
    const next = coords[(i + 1) % points]
    const m = mid(curr, next)
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`
  }
  return `${d} Z`
}

export function toggleThemeWithRipple(
  event: React.MouseEvent<HTMLElement>,
  isDark: boolean,
  setTheme: (theme: 'light' | 'dark') => void
) {
  const nextTheme = isDark ? 'light' : 'dark'

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches

  if (
    prefersReducedMotion ||
    typeof document.startViewTransition !== 'function'
  ) {
    setTheme(nextTheme)
    return
  }

  // Simple cross-fade mode when user chooses "Fade" in Settings
  if (getUiEffectsPrefs().themeTransitionMode === 'fade') {
    const transition = document.startViewTransition(() => {
      const root = document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(nextTheme)
      flushSync(() => {
        setTheme(nextTheme)
      })
    })
    transition.ready.then(() => {
      document.documentElement.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 320,
        easing: 'ease-out',
        pseudoElement: '::view-transition-new(root)',
      })
    })
    return
  }

  // Prefer exact mouse click coordinates; fall back to element center for keyboard triggers
  const rect = event.currentTarget.getBoundingClientRect()
  const x =
    event.clientX > 0 || event.clientY > 0
      ? event.clientX
      : rect.left + rect.width / 2
  const y =
    event.clientX > 0 || event.clientY > 0
      ? event.clientY
      : rect.top + rect.height / 2

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )
  // Minimum radius inside viewBox=1000 is ~208, so scale by ~5.0x to cover every corner
  const finalSize = endRadius * 5.0

  const blobPath = buildOrganicBlobPath(Math.random() * 100)
  const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path d="${blobPath}" fill="black"/></svg>`
  const maskDataUrl = `url("data:image/svg+xml,${encodeURIComponent(maskSvg)}")`

  // Synchronized glowing wavy halo ring using the exact same organic blob path
  const ringStroke =
    nextTheme === 'light'
      ? 'rgba(255, 255, 255, 0.85)'
      : 'rgba(186, 230, 253, 0.72)'
  const ringGlow =
    nextTheme === 'light'
      ? 'rgba(186, 230, 253, 0.45)'
      : 'rgba(99, 102, 241, 0.35)'

  const ring = document.createElement('div')
  ring.className = 'theme-ripple-ring'
  ring.style.left = `${x}px`
  ring.style.top = `${y}px`
  ring.style.width = `${finalSize}px`
  ring.style.height = `${finalSize}px`
  ring.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" style="width:100%;height:100%;overflow:visible;filter:drop-shadow(0 0 18px ${ringGlow})"><path d="${blobPath}" fill="none" stroke="${ringStroke}" stroke-width="5"/></svg>`
  document.body.appendChild(ring)

  const transition = document.startViewTransition(() => {
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(nextTheme)
    flushSync(() => {
      setTheme(nextTheme)
    })
  })

  transition.ready.then(() => {
    const easing = 'cubic-bezier(0.45, 0, 0.9, 0.6)'

    document.documentElement.animate(
      [
        {
          maskImage: maskDataUrl,
          maskRepeat: 'no-repeat',
          maskSize: '0px 0px',
          maskPosition: `${x}px ${y}px`,
        },
        {
          maskImage: maskDataUrl,
          maskRepeat: 'no-repeat',
          maskSize: `${finalSize}px ${finalSize}px`,
          maskPosition: `${x - finalSize / 2}px ${y - finalSize / 2}px`,
        },
      ],
      {
        duration: 1000,
        easing,
        pseudoElement: '::view-transition-new(root)',
      }
    )

    document.documentElement.animate(
      [
        { transform: 'scale(0)', opacity: 0.95 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      {
        duration: 1000,
        easing,
        pseudoElement: '::view-transition-new(theme-ripple-ring)',
      }
    )
  })

  transition.finished.finally(() => {
    ring.remove()
  })
}

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const [isBouncing, setIsBouncing] = useState(false)
  const bounceTimerRef = useRef<number | null>(null)

  /* Update theme-color meta tag
   * when theme is updated */
  useEffect(() => {
    const themeColor = isDark ? '#020817' : '#fff'
    const metaThemeColor = document.querySelector("meta[name='theme-color']")
    if (metaThemeColor) metaThemeColor.setAttribute('content', themeColor)
  }, [isDark])

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current)
      }
    }
  }, [])

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Trigger subtle press/bounce feedback on the button
    setIsBouncing(false)
    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current)
    }
    window.requestAnimationFrame(() => {
      setIsBouncing(true)
      bounceTimerRef.current = window.setTimeout(() => {
        setIsBouncing(false)
      }, 320)
    })

    toggleThemeWithRipple(event, isDark, setTheme)
  }

  return (
    <Button
      variant='ghost'
      size='icon'
      onClick={handleToggle}
      aria-label={
        isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
      }
      title={
        isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
      }
      className={cn(
        'group relative scale-95 rounded-full transition-transform',
        isBouncing && 'animate-theme-bounce'
      )}
    >
      {/* Current mode icon (hides on hover) */}
      {isDark ? (
        <Moon className='size-[1.2rem] scale-100 rotate-0 transition-all group-hover:scale-0 group-hover:rotate-90' />
      ) : (
        <Sun className='size-[1.2rem] scale-100 rotate-0 transition-all group-hover:scale-0 group-hover:-rotate-90' />
      )}

      {/* Next mode icon (appears on hover) */}
      {isDark ? (
        <Sun className='absolute size-[1.2rem] scale-0 -rotate-90 transition-all group-hover:scale-100 group-hover:rotate-0' />
      ) : (
        <Moon className='absolute size-[1.2rem] scale-0 rotate-90 transition-all group-hover:scale-100 group-hover:rotate-0' />
      )}

      <span className='sr-only'>
        {isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      </span>
    </Button>
  )
}
