import { useEffect, useRef, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/context/theme-provider'
import { toggleThemeWithRipple } from '@/lib/theme-transition'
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
