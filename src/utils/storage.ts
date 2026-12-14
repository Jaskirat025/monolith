/**
 * Small typed wrapper around localStorage for preferences that are not part of
 * the IndexedDB document store (theme, intentional rest days, sync credentials).
 */

export type ThemeId = 'emerald' | 'oled'

export const STORAGE_KEYS = {
  theme: 'monolith.theme',
  restDays: 'monolith.restDays',
  profileName: 'monolith.profile.name',
  locale: 'monolith.locale',
  onboarded: 'monolith.onboarded',
  gistToken: 'monolith.gist.token',
  gistId: 'monolith.gist.id',
  gistSyncedAt: 'monolith.gist.syncedAt',
  timer: 'monolith.timer',
} as const

export const readJSON = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const writeJSON = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or unavailable — the app keeps working in memory */
  }
}

export const readString = (key: string, fallback = ''): string => {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export const writeString = (key: string, value: string): void => {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

export const removeKeys = (...keys: string[]): void => {
  keys.forEach((key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
  })
}

export const readTheme = (): ThemeId => {
  const value = readString(STORAGE_KEYS.theme, 'emerald')
  return value === 'oled' ? 'oled' : 'emerald'
}

export const readProfileName = (): string => readString(STORAGE_KEYS.profileName).trim().slice(0, 24)

export const writeProfileName = (name: string): void => {
  writeString(STORAGE_KEYS.profileName, name.trim().slice(0, 24))
}

export const readOnboarded = (): boolean => readString(STORAGE_KEYS.onboarded) === '1'

export const writeOnboarded = (value: boolean): void => {
  writeString(STORAGE_KEYS.onboarded, value ? '1' : '')
}

export const readRestDays = (): string[] => readJSON<string[]>(STORAGE_KEYS.restDays, [])

export const writeRestDays = (days: string[]): void => {
  writeJSON(STORAGE_KEYS.restDays, Array.from(new Set(days)).sort())
}
