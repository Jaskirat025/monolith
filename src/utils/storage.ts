/**
 * Small typed wrapper around localStorage for preferences that are not part of
 * the IndexedDB document store (theme, intentional rest days, sync credentials,
 * native bridge settings). Keys are namespaced in public demo mode.
 */
import { STORAGE_PREFIX } from './demo'

export type ThemeId = 'emerald' | 'oled'
export type AmbientSoundId = 'off' | 'brown' | 'rain' | 'fire' | 'drone'

const key = (name: string): string => `${STORAGE_PREFIX}${name}`

export const STORAGE_KEYS = {
  theme: key('theme'),
  restDays: key('restDays'),
  profileName: key('profile.name'),
  locale: key('locale'),
  onboarded: key('onboarded'),
  gistToken: key('gist.token'),
  gistId: key('gist.id'),
  gistSyncedAt: key('gist.syncedAt'),
  timer: key('timer'),
  audioKind: key('audio.kind'),
  blockedApps: key('focus.blockedApps'),
  blockDuringFocus: key('focus.blockDuringFocus'),
  silenceMonolith: key('focus.silenceMonolith'),
  monolithMinutes: key('focus.monolithMinutes'),
  emergencyUnlocks: key('focus.emergencyUnlocks'),
  demoSeed: key('demo.seed'),
  demoBannerDismissed: key('demo.dismissed'),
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

/* ---------- Ambient procedural sound ---------- */

const SOUND_IDS: AmbientSoundId[] = ['off', 'brown', 'rain', 'fire', 'drone']

export const readAmbientSound = (): AmbientSoundId => {
  const value = readString(STORAGE_KEYS.audioKind, 'off')
  return (SOUND_IDS as string[]).includes(value) ? (value as AmbientSoundId) : 'off'
}

export const writeAmbientSound = (kind: AmbientSoundId): void => {
  writeString(STORAGE_KEYS.audioKind, kind)
}

/* ---------- Deep Focus / Monolith Mode ---------- */

export const readBlockedApps = (): string[] => {
  const value = readJSON<unknown>(STORAGE_KEYS.blockedApps, [])
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

export const writeBlockedApps = (apps: string[]): void => {
  writeJSON(STORAGE_KEYS.blockedApps, Array.from(new Set(apps)))
}

export const readBool = (storageKey: string, fallback: boolean): boolean => {
  const value = readString(storageKey, fallback ? '1' : '0')
  return value === '1'
}

export const writeBool = (storageKey: string, value: boolean): void => {
  writeString(storageKey, value ? '1' : '0')
}

export const readMonolithMinutes = (): number => {
  const value = Number.parseInt(readString(STORAGE_KEYS.monolithMinutes, '40'), 10)
  return [25, 40, 60, 90].includes(value) ? value : 40
}

export const writeMonolithMinutes = (minutes: number): void => {
  writeString(STORAGE_KEYS.monolithMinutes, String(minutes))
}

export const readEmergencyUnlocks = (): number => {
  const value = Number.parseInt(readString(STORAGE_KEYS.emergencyUnlocks, '1'), 10)
  return value === 2 ? 2 : 1
}

export const writeEmergencyUnlocks = (count: number): void => {
  writeString(STORAGE_KEYS.emergencyUnlocks, String(count === 2 ? 2 : 1))
}
