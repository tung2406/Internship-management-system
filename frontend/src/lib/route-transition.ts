import { getUiEffectsPrefs } from './ui-effects'

export type NavDirection = 'down' | 'up'

let transitioning = false
let enterCleanup: (() => void) | null = null

function isVisibleInViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  return rect.bottom > 0 && rect.top < window.innerHeight
}

function getMainStaggerRoots(main: HTMLElement, visibleOnly: boolean) {
  const candidates = Array.from(
    main.querySelectorAll<HTMLElement>('.animate-stagger-in')
  )
  return candidates.filter(el => {
    if (visibleOnly && !isVisibleInViewport(el)) return false
    // Skip nested animated elements whose parent is already transitioning
    return !candidates.some(
      other =>
        other !== el &&
        other.contains(el) &&
        (!visibleOnly || isVisibleInViewport(other))
    )
  })
}

export function clearRouteTransitionState() {
  enterCleanup?.()
  enterCleanup = null
  if (typeof document !== 'undefined') {
    document.documentElement.removeAttribute('data-nav-dir')
  }
}

/**
 * Slides only the currently visible components inside <main> out in the
 * navigation direction without changing data-nav-dir prematurely.
 * Returns the outgoing <main> node so scheduleRouteEnter never re-animates it.
 */
export async function animateRouteExit(
  direction: NavDirection
): Promise<HTMLElement | null> {
  if (typeof window === 'undefined' || transitioning) return null

  clearRouteTransitionState()

  const root = document.documentElement
  if (
    !getUiEffectsPrefs().routeTransitionEnabled ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return null
  }

  const main = document.querySelector<HTMLElement>('main')
  if (!main) {
    root.setAttribute('data-nav-dir', direction)
    return null
  }

  const visibleRoots = getMainStaggerRoots(main, true)
  if (visibleRoots.length === 0) {
    root.setAttribute('data-nav-dir', direction)
    return main
  }

  // Exit order matches travel direction:
  // going down -> top leaves first (glides up)
  // going up   -> bottom leaves first (glides down)
  visibleRoots.sort((a, b) => {
    const diff = a.getBoundingClientRect().top - b.getBoundingClientRect().top
    return direction === 'down' ? diff : -diff
  })

  const exitY = direction === 'down' ? -28 : 28
  const stepMs = 36
  const maxDelayMs = 180
  const durationMs = 210

  transitioning = true
  try {
    const animations = visibleRoots.map((el, idx) => {
      const delay = Math.min(idx * stepMs, maxDelayMs)
      return el.animate(
        [
          { transform: 'translateY(0px)', opacity: 1 },
          { transform: `translateY(${exitY}px)`, opacity: 0 },
        ],
        {
          duration: durationMs,
          delay,
          easing: 'cubic-bezier(0.55, 0, 1, 0.45)',
          fill: 'forwards',
        }
      ).finished
    })

    await Promise.race([
      Promise.allSettled(animations),
      new Promise(resolve =>
        window.setTimeout(resolve, maxDelayMs + durationMs + 40)
      ),
    ])

    // Mark direction only AFTER exit completes so the outgoing page never flashes
    root.setAttribute('data-nav-dir', direction)
    return main
  } finally {
    transitioning = false
  }
}

function playEnterOnMain(main: HTMLElement, direction: NavDirection) {
  const root = document.documentElement
  const targets = getMainStaggerRoots(main, true)
  if (targets.length === 0) {
    root.removeAttribute('data-nav-dir')
    return
  }

  // Going down -> top appears first (from below)
  // Going up   -> bottom appears first (from above)
  targets.sort((a, b) => {
    const diff = a.getBoundingClientRect().top - b.getBoundingClientRect().top
    return direction === 'down' ? diff : -diff
  })

  const startY = direction === 'down' ? 32 : -32
  const stepMs = 50
  const maxDelayMs = 300
  const durationMs = 420

  const finished = targets.map((el, idx) => {
    const delay = Math.min(idx * stepMs, maxDelayMs)
    return el.animate(
      [
        { transform: `translateY(${startY}px)`, opacity: 0 },
        { transform: 'translateY(0px)', opacity: 1 },
      ],
      {
        duration: durationMs,
        delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      }
    ).finished
  })

  // Keep non-visible below-the-fold items cleanly visible when user scrolls
  const allRoots = getMainStaggerRoots(main, false)
  const visibleSet = new Set(targets)
  for (const el of allRoots) {
    if (!visibleSet.has(el)) {
      el.style.opacity = '1'
      el.style.transform = 'none'
    }
  }

  void Promise.allSettled(finished).finally(() => {
    // Lock animation off on already-entered elements before removing data-nav-dir
    // so the default CSS .animate-stagger-in rule does not replay from opacity: 0
    for (const el of allRoots) {
      el.style.animation = 'none'
      el.style.opacity = '1'
      el.style.transform = 'none'
    }
    root.removeAttribute('data-nav-dir')
  })
}

/**
 * Waits until the NEW route's <main> with .animate-stagger-in mounts (even on
 * slow lazy-loaded chunks) and runs the directional enter wave. Always clears
 * data-nav-dir after a safety timeout so content can never stay stuck at opacity 0.
 */
export function scheduleRouteEnter(
  direction: NavDirection,
  previousMain: HTMLElement | null = null
) {
  if (typeof window === 'undefined') return
  if (
    !getUiEffectsPrefs().routeTransitionEnabled ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    clearRouteTransitionState()
    return
  }

  let done = false
  let observer: MutationObserver | null = null
  let safetyTimer = 0
  let rafId = 0

  const cleanup = () => {
    observer?.disconnect()
    observer = null
    if (safetyTimer) window.clearTimeout(safetyTimer)
    if (rafId) window.cancelAnimationFrame(rafId)
    if (enterCleanup === cleanup) enterCleanup = null
  }
  enterCleanup = cleanup

  const tryStart = (): boolean => {
    if (done) return true
    const currentMain = document.querySelector<HTMLElement>('main')
    if (!currentMain || currentMain === previousMain) return false
    if (getMainStaggerRoots(currentMain, true).length === 0) return false

    done = true
    cleanup()
    playEnterOnMain(currentMain, direction)
    return true
  }

  rafId = window.requestAnimationFrame(() => {
    if (tryStart()) return

    observer = new MutationObserver(() => {
      tryStart()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    // Safety cap: if lazy chunk takes >1.8s or route fails, release opacity lock
    safetyTimer = window.setTimeout(() => {
      if (done) return
      done = true
      cleanup()
      const currentMain = document.querySelector<HTMLElement>('main')
      if (currentMain && currentMain !== previousMain) {
        playEnterOnMain(currentMain, direction)
      } else {
        document.documentElement.removeAttribute('data-nav-dir')
      }
    }, 1800)
  })
}
