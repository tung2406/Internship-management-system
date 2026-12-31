import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

const EDUNERA_TILES = [
  { x: 6.4, y: 0 },
  { x: 0, y: 6.4 },
  { x: 6.4, y: 12.8 },
  { x: 0, y: 19.2 },
  { x: 6.4, y: 25.6 },
] as const

export type BrandLoaderProps = {
  className?: string
  /** Accessibility label when rendered as a standalone status indicator. */
  label?: string
  /** Hide from assistive tech when adjacent text already describes loading. */
  decorative?: boolean
  /** Play the 5-tile flip wave only once (e.g., splash intro on reload). */
  once?: boolean
}

export function BrandLoader({
  className,
  label = 'Đang tải...',
  decorative = false,
  once = false,
}: BrandLoaderProps) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 12.8 32'
      fill='currentColor'
      role={decorative ? undefined : 'status'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={cn('inline-block h-6 w-auto shrink-0', className)}
    >
      {EDUNERA_TILES.map((tile, index) => (
        <rect
          key={index}
          x={tile.x}
          y={tile.y}
          width={6.4}
          height={6.4}
          rx={0.6}
          className='animate-edunera-tile'
          style={
            {
              '--tile-index': index,
              ...(once
                ? {
                    animationDuration: '900ms',
                    animationDelay: `${index * 75}ms`,
                    animationIterationCount: 1,
                    animationFillMode: 'both',
                  }
                : undefined),
            } as CSSProperties
          }
        />
      ))}
    </svg>
  )
}
