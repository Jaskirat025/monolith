import { translate, type Locale, type MessageKey } from './index'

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
