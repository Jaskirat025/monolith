import { translate, type Locale, type MessageKey } from './index'

/**
 * Canonical units created by the omni-bar and sample data. Stored user data
 * keeps these keys so they can follow the selected language later.
 */
const UNIT_KEYS: Record<string, MessageKey> = {
  glasses: 'units.glasses',
  pages: 'units.pages',
  reps: 'units.reps',
  km: 'units.km',
  mi: 'units.mi',
  L: 'units.liters',
  min: 'units.min',
}

export const unitLabel = (unit: string, locale: Locale): string => {
  const key = UNIT_KEYS[unit]
  return key ? translate(locale, key) : unit
}

export const isTimedUnit = (unit: string): boolean => unit === 'min'
