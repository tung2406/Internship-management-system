export type ThemeTransitionMode = 'splash' | 'fade'

export type UiEffectsPrefs = {
  splashEnabled: boolean
  diagonalFadeEnabled: boolean
  routeTransitionEnabled: boolean
  sidebarHoverGlideEnabled: boolean
  sidebarActiveGlideEnabled: boolean
  themeTransitionMode: ThemeTransitionMode
}

const STORAGE_KEY = 'edunera-ui-effects'

const DEFAULT_PREFS: UiEffectsPrefs = {
  splashEnabled: true,
  diagonalFadeEnabled: true,
  routeTransitionEnabled: true,
  sidebarHoverGlideEnabled: true,
  sidebarActiveGlideEnabled: true,
  themeTransitionMode: 'splash',
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function getUiEffectsPrefs(): UiEffectsPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<UiEffectsPrefs>
    return {
      splashEnabled: readBool(parsed.splashEnabled, DEFAULT_PREFS.splashEnabled),
      diagonalFadeEnabled: readBool(
        parsed.diagonalFadeEnabled,
        DEFAULT_PREFS.diagonalFadeEnabled
      ),
      routeTransitionEnabled: readBool(
        parsed.routeTransitionEnabled,
        DEFAULT_PREFS.routeTransitionEnabled
      ),
      sidebarHoverGlideEnabled: readBool(
        parsed.sidebarHoverGlideEnabled,
        DEFAULT_PREFS.sidebarHoverGlideEnabled
      ),
      sidebarActiveGlideEnabled: readBool(
        parsed.sidebarActiveGlideEnabled,
        DEFAULT_PREFS.sidebarActiveGlideEnabled
      ),
      themeTransitionMode:
        parsed.themeTransitionMode === 'fade' ? 'fade' : 'splash',
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function setUiEffectsPrefs(
  patch: Partial<UiEffectsPrefs>
): UiEffectsPrefs {
  const next = { ...getUiEffectsPrefs(), ...patch }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
  return next
}
