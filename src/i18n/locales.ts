import { STORAGE_KEYS, readString, writeString } from '../utils/storage'
import { urlLocaleParam } from '../utils/demo'

export const LOCALES = ['en', 'it', 'es', 'fr', 'de', 'pt'] as const

export type Locale = (typeof LOCALES)[number]

/** Language names are always shown in their own language. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  it: 'Italiano',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  pt: 'Português',
}

export const normalizeLocale = (value: unknown): Locale | null => {
  if (typeof value !== 'string') return null
  const base = value.toLowerCase().split(/[-_]/)[0]
  return (LOCALES as readonly string[]).includes(base) ? (base as Locale) : null
}

/** Picks the first supported language from the device preferences, or English. */
export const detectLocale = (): Locale => {
  if (typeof navigator === 'undefined') return 'en'
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const candidate of candidates) {
    const match = normalizeLocale(candidate)
    if (match) return match
  }
  return 'en'
}

export const readLocale = (): Locale =>
  normalizeLocale(urlLocaleParam()) ??
  normalizeLocale(readString(STORAGE_KEYS.locale)) ??
  detectLocale()

export const writeLocale = (locale: Locale): void => {
  writeString(STORAGE_KEYS.locale, locale)
  if (typeof document !== 'undefined') document.documentElement.lang = locale
}
