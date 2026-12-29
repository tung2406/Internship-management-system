import { useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/context/theme-provider'
import { cn } from '@/lib/utils'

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
    const nextTheme = isDark ? 'light' : 'dark'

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

    const rect = event.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )

    const ring = document.createElement('div')
    ring.className = cn(
      'theme-ripple-ring',
      nextTheme === 'light'
        ? 'theme-ripple-ring--light'
        : 'theme-ripple-ring--dark'
    )
    ring.style.left = `${x}px`
    ring.style.top = `${y}px`
    ring.style.width = `${endRadius * 2}px`
    ring.style.height = `${endRadius * 2}px`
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
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      )

      document.documentElement.animate(
        {
          transform: ['scale(0)', 'scale(1)'],
          opacity: [0.95, 0.75, 0],
        },
        {
          duration: 550,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(theme-ripple-ring)',
        }
      )
    })

    transition.finished.finally(() => {
      ring.remove()
    })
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
