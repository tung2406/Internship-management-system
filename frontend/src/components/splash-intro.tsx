import { useEffect, useRef, useState } from 'react'
import { BrandLoader } from '@/components/ui/brand-loader'
import { useTheme } from '@/context/theme-provider'
import { getUiEffectsPrefs } from '@/lib/ui-effects'

// Play only once per full page reload (never on client-side route transitions)
let hasPlayedSplash = false

function buildSplashHolePath(seed: number): string {
  const points = 32
  const baseRadius = 100
  const f1 = 3 + (Math.floor(seed) % 2)
  const f2 = 5 + (Math.floor(seed * 1.3) % 3)
  const p1 = seed * 1.9
  const p2 = seed * 3.2

  const coords: { x: number; y: number }[] = []
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2
    const r =
      baseRadius +
      Math.sin(angle * f1 + p1) * 18 +
      Math.sin(angle * f2 + p2) * 11
    coords.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    })
  }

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

export function SplashIntro() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const [visible, setVisible] = useState(() => {
    if (hasPlayedSplash || typeof window === 'undefined') return false
    if (!getUiEffectsPrefs().splashEnabled) return false
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [holePath] = useState(() => buildSplashHolePath(Math.random() * 100))
  const [holeOrigin, setHoleOrigin] = useState({ x: 32, y: 32 })
  const [viewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1440, h: 900 }
  )

  const gradLayerRef = useRef<SVGRectElement | null>(null)
  const holePathRef = useRef<SVGPathElement | null>(null)
  const logoRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!visible) return
    hasPlayedSplash = true

    const vw = window.innerWidth
    const vh = window.innerHeight

    const root = document.documentElement
    root.setAttribute('data-intro-playing', 'true')

    const logo = logoRef.current
    const gradLayer = gradLayerRef.current
    if (!logo) {
      root.removeAttribute('data-intro-playing')
      setVisible(false)
      return
    }

    let cancelled = false
    let revealTimer: number | null = null
    let staggerTimer: number | null = null

    // Step 0: Ultra-fast fade into #0099ff circular gradient + subtle logo enter (0.97 -> 1, opacity 0 -> 1)
    if (gradLayer) {
      gradLayer.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 220,
        easing: 'ease-out',
        fill: 'forwards',
      })
    }

    logo.animate(
      [
        { transform: 'translateY(14px) scale(0.88)', opacity: 0, offset: 0 },
        { transform: 'translateY(-18px) scale(1.16)', opacity: 1, offset: 0.24 },
        { transform: 'translateY(10px) scale(0.94)', opacity: 1, offset: 0.48 },
        { transform: 'translateY(-5px) scale(1.04)', opacity: 1, offset: 0.68 },
        { transform: 'translateY(2px) scale(0.99)', opacity: 1, offset: 0.85 },
        { transform: 'translateY(0px) scale(1)', opacity: 1, offset: 1 },
      ],
      {
        duration: 1180,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      }
    )

    // Wait until the single 5-tile flip wave finishes (4 * 75ms + 900ms = 1200ms) before flying
    const startTimer = window.setTimeout(() => {
      if (cancelled) return

      const target = document.querySelector<HTMLElement>('[data-brand-logo]')
      const visibleImg = target
        ? Array.from(target.querySelectorAll<HTMLImageElement>('img')).find(
            img => img.getBoundingClientRect().width > 0
          )
        : undefined
      const targetRect =
        visibleImg?.getBoundingClientRect() ?? target?.getBoundingClientRect()
      const logoRect = logo.getBoundingClientRect()

      // Square compact mark uses true center; wide horizontal logo aligns with its leading mark
      const isCompactMark = targetRect
        ? targetRect.width <= targetRect.height * 1.3
        : true
      const destCenterX = targetRect
        ? targetRect.left +
          (isCompactMark
            ? targetRect.width / 2
            : Math.min(targetRect.width, targetRect.height) / 2)
        : 32
      const destCenterY = targetRect
        ? targetRect.top + targetRect.height / 2
        : 32
      const startCenterX = logoRect.left + logoRect.width / 2
      const startCenterY = logoRect.top + logoRect.height / 2

      setHoleOrigin({ x: destCenterX, y: destCenterY })

      const dx = destCenterX - startCenterX
      const dy = destCenterY - startCenterY
      const destSize = targetRect ? Math.min(targetRect.height, 36) : 32
      const endScale = destSize / logoRect.width

      // Step 1: Fly logo straight to its corner slot, easing opacity gently to 0.7
      const flyAnim = logo.animate(
        [
          { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${endScale})`,
            opacity: 0.7,
          },
        ],
        {
          duration: 680,
          easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
          fill: 'forwards',
        }
      )

      // Step 2: Start the wavy splash reveal slightly before the logo lands (at 420ms / 680ms)
      revealTimer = window.setTimeout(() => {
        if (cancelled) return

        const holeEl = holePathRef.current
        if (!holeEl) {
          root.removeAttribute('data-intro-playing')
          setVisible(false)
          return
        }

        const maxDist = Math.hypot(
          Math.max(destCenterX, vw - destCenterX),
          Math.max(destCenterY, vh - destCenterY)
        )
        const finalScale = maxDist / 68

        const revealAnim = holeEl.animate(
          [{ transform: 'scale(0)' }, { transform: `scale(${finalScale})` }],
          {
            duration: 900,
            easing: 'cubic-bezier(0.45, 0, 0.9, 0.6)',
            fill: 'forwards',
          }
        )

        // Release staggered component fade-in 0.5s before the 900ms splash wave ends
        staggerTimer = window.setTimeout(() => {
          if (!cancelled) root.removeAttribute('data-intro-playing')
        }, 400)

        revealAnim.onfinish = () => {
          if (cancelled) return
          root.removeAttribute('data-intro-playing')
          setVisible(false)
        }
      }, 420)

      flyAnim.onfinish = () => {
        if (cancelled) return
        logo.style.visibility = 'hidden'
      }
    }, 1220)

    return () => {
      cancelled = true
      window.clearTimeout(startTimer)
      if (revealTimer !== null) window.clearTimeout(revealTimer)
      if (staggerTimer !== null) window.clearTimeout(staggerTimer)
      root.removeAttribute('data-intro-playing')
    }
  }, [visible])

  if (!visible) return null

  const gradCx = viewport.w / 2
  const gradCy = viewport.h / 2
  // True circular radius covering the entire viewport uniformly
  const gradRadius = Math.hypot(viewport.w, viewport.h) / 2

  return (
    <div
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 z-[100] flex items-center justify-center'
    >
      <svg className='absolute inset-0 size-full'>
        <defs>
          <radialGradient
            id='splash-brand-grad'
            gradientUnits='userSpaceOnUse'
            cx={gradCx}
            cy={gradCy}
            r={gradRadius}
          >
            {isDark ? (
              <>
                <stop offset='0%' stopColor='#0b1220' />
                <stop offset='34%' stopColor='#0c2f4f' />
                <stop offset='72%' stopColor='#006bb3' />
                <stop offset='100%' stopColor='#0099ff' />
              </>
            ) : (
              <>
                <stop offset='0%' stopColor='#ffffff' />
                <stop offset='34%' stopColor='#e0f2fe' />
                <stop offset='72%' stopColor='#38b2ff' />
                <stop offset='100%' stopColor='#0099ff' />
              </>
            )}
          </radialGradient>
          <mask id='splash-reveal-mask'>
            <rect width='100%' height='100%' fill='white' />
            <g transform={`translate(${holeOrigin.x}, ${holeOrigin.y})`}>
              <path
                ref={holePathRef}
                d={holePath}
                fill='black'
                style={{
                  transformOrigin: '0px 0px',
                  transform: 'scale(0)',
                }}
              />
            </g>
          </mask>
        </defs>

        <g mask='url(#splash-reveal-mask)'>
          {/* Base solid layer matching current light/dark background for the fast fade-in */}
          <rect
            width='100%'
            height='100%'
            fill={isDark ? '#0b1220' : '#ffffff'}
          />
          <rect
            ref={gradLayerRef}
            width='100%'
            height='100%'
            fill='url(#splash-brand-grad)'
            style={{ opacity: 0 }}
          />
        </g>
      </svg>

      {/* Solid flying logo matching light/dark contrast, flipping 5 tiles once on reload */}
      <div
        ref={logoRef}
        className='relative flex size-28 items-center justify-center will-change-transform'
        style={{ opacity: 0, transform: 'scale(0.97)' }}
      >
        <BrandLoader
          decorative
          once
          className={
            isDark ? 'size-full text-white' : 'size-full text-black'
          }
        />
      </div>
    </div>
  )
}
