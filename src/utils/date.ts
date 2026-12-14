import { translate, type Locale } from '../i18n'

const pad = (n: number) => String(n).padStart(2, '0')

export const DAY_MS = 86_400_000

const formatterCache = new Map<string, Intl.DateTimeFormat>()

const formatter = (locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const key = `${locale}:${JSON.stringify(options)}`
  let value = formatterCache.get(key)
  if (!value) {
    value = new Intl.DateTimeFormat(locale, options)
    formatterCache.set(key, value)
  }
  return value
}

const capitalize = (value: string): string =>
  value ? `${value.charAt(0).toLocaleUpperCase()}${value.slice(1)}` : value

const stripDot = (value: string): string => value.replace(/\.$/, '')

/** Monday 1 January 2024, used to anchor Monday-first weekday labels. */
const WEEK_ANCHOR = new Date(2024, 0, 1)

/** YYYY-MM-DD in local time. */
export const toKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const todayKey = (): string => toKey(new Date())

export const fromKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

export const addDays = (date: Date, amount: number): Date => {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + amount)
  return copy
}

export const addMonths = (date: Date, amount: number): Date => {
  const copy = new Date(date.getFullYear(), date.getMonth() + amount, 1)
  return copy
}

export const startOfWeek = (date: Date): Date => {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = (copy.getDay() + 6) % 7 // Monday = 0
  return addDays(copy, -day)
}

export const weekDates = (date: Date): Date[] => {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export const monthWeeks = (year: number, month: number): Array<Array<Date | null>> => {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const cells: Array<Date | null> = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= days; day += 1) cells.push(new Date(year, month, day))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: Array<Array<Date | null>> = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export const daysBetween = (a: Date, b: Date): number =>
  Math.round((fromKey(toKey(b)).getTime() - fromKey(toKey(a)).getTime()) / DAY_MS)

export const isToday = (date: Date): boolean => toKey(date) === todayKey()

export const isSunday = (date: Date): boolean => date.getDay() === 0

/** Monday-first single-letter weekday initials, localized. */
export const weekdayInitials = (locale: Locale = 'en'): string[] =>
  Array.from({ length: 7 }, (_, index) =>
    stripDot(formatter(locale, { weekday: 'narrow' }).format(addDays(WEEK_ANCHOR, index)))
      .slice(0, 2)
      .toLocaleUpperCase(locale),
  )

/** Monday-first short weekday labels, localized and uppercase. */
export const weekdayShort = (locale: Locale = 'en'): string[] =>
  Array.from({ length: 7 }, (_, index) =>
    stripDot(formatter(locale, { weekday: 'short' }).format(addDays(WEEK_ANCHOR, index)))
      .toLocaleUpperCase(locale),
  )

/** Twelve short month labels, localized and uppercase. */
export const monthsShort = (locale: Locale = 'en'): string[] =>
  Array.from({ length: 12 }, (_, month) =>
    stripDot(formatter(locale, { month: 'short' }).format(new Date(2024, month, 1)))
      .toLocaleUpperCase(locale),
  )

/** "MON 14 DEC", localized and compact. */
export const headerDate = (date: Date, locale: Locale = 'en'): string =>
  `${weekdayShort(locale)[(date.getDay() + 6) % 7]} ${date.getDate()} ${monthsShort(locale)[date.getMonth()]}`

/** "Monday 14 December", following the locale's natural order. */
export const longDate = (key: string, locale: Locale = 'en'): string => {
  const date = fromKey(key)
  return capitalize(
    stripDot(formatter(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(date)),
  )
}

/** "14 Dec", localized. */
export const shortDate = (key: string, locale: Locale = 'en'): string => {
  const date = fromKey(key)
  const parts = formatter(locale, { day: 'numeric', month: 'short' }).formatToParts(date)
  const day = parts.find((part) => part.type === 'day')?.value ?? String(date.getDate())
  const month = stripDot(parts.find((part) => part.type === 'month')?.value ?? '')
  return `${day} ${month}`.trim()
}

/** "Today" / "Tomorrow" / "Yesterday" / localized long date. */
export const relativeDay = (key: string, locale: Locale = 'en'): string => {
  const diff = daysBetween(new Date(), fromKey(key))
  if (diff === 0) return translate(locale, 'common.today')
  if (diff === 1) return translate(locale, 'common.tomorrow')
  if (diff === -1) return translate(locale, 'common.yesterday')
  return longDate(key, locale)
}

export const formatMonthTitle = (date: Date, locale: Locale = 'en'): string =>
  capitalize(stripDot(formatter(locale, { month: 'long', year: 'numeric' }).format(date)))

export const formatClock = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.round(totalSeconds))
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`
}

export const formatMinutes = (minutes: number): string => {
  if (minutes < 60) return `${Math.round(minutes)}m`
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

export const formatHours = (minutes: number): string => {
  const hours = minutes / 60
  return Number.isInteger(hours) ? `${hours}` : hours.toFixed(1)
}

/** Day of the year, 1-based. */
export const dayOfYear = (date: Date): number => daysBetween(new Date(date.getFullYear(), 0, 1), date) + 1
