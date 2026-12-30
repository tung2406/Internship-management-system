export type ThemeTransitionMode = 'splash' | 'fade'

export type UiEffectsPrefs = {
  splashEnabled: boolean
  themeTransitionMode: ThemeTransitionMode
}

const STORAGE_KEY = 'edunera-ui-effects'

const DEFAULT_PREFS: UiEffectsPrefs = {
  splashEnabled: true,
  themeTransitionMode: 'splash',
}

export function getUiEffectsPrefs(): UiEffectsPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<UiEffectsPrefs>
    return {
      splashEnabled:
        typeof parsed.splashEnabled === 'boolean'
          ? parsed.splashEnabled
          : DEFAULT_PREFS.splashEnabled,
      themeTransitionMode:
        parsed.themeTransitionMode === 'fade' ? 'fade' : 'splash',
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function setUiEffectsPrefs(patch: Partial<UiEffectsPrefs>): UiEffectsPrefs {
  const next = { ...getUiEffectsPrefs(), ...patch }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
  return next
}
