import {
  db,
  type FocusSession,
  type Habit,
  type HabitLog,
  type MoodLog,
  type Note,
  type Task,
} from './database'
import {
  readProfileName,
  readRestDays,
  readTheme,
  writeProfileName,
  writeRestDays,
  type ThemeId,
} from '../utils/storage'
import { toKey } from '../utils/date'
import {
  normalizeLocale,
  readLocale,
  translate,
  writeLocale,
  type Locale,
} from '../i18n'

export const BACKUP_VERSION = 1

export interface BackupData {
  tasks: Task[]
  habits: Habit[]
  habitLogs: HabitLog[]
  notes: Note[]
  focusSessions: FocusSession[]
  moodLogs: MoodLog[]
}

export interface BackupPayload {
  app: 'monolith'
  version: number
  exportedAt: string
  data: BackupData
  preferences: {
    theme: ThemeId
    restDays: string[]
    profileName: string
    locale: Locale
  }
}

export async function createSnapshot(): Promise<BackupPayload> {
  const [tasks, habits, habitLogs, notes, focusSessions, moodLogs] = await Promise.all([
    db.tasks.toArray(),
    db.habits.toArray(),
    db.habitLogs.toArray(),
    db.notes.toArray(),
    db.focusSessions.toArray(),
    db.moodLogs.toArray(),
  ])

  return {
    app: 'monolith',
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: { tasks, habits, habitLogs, notes, focusSessions, moodLogs },
    preferences: {
      theme: readTheme(),
      restDays: readRestDays(),
      profileName: readProfileName(),
      locale: readLocale(),
    },
  }
}

export const snapshotToJSON = (payload: BackupPayload): string => JSON.stringify(payload, null, 2)

export const backupFileName = (date = new Date()): string => {
  const time = `${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`
  return `monolith-backup-${toKey(date)}-${time}.json`
}

export function downloadSnapshot(payload: BackupPayload): string {
  const name = backupFileName()
  const blob = new Blob([snapshotToJSON(payload)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return name
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

const assertArray = (value: unknown, name: string, locale: Locale): unknown[] => {
  if (!Array.isArray(value)) {
    throw new Error(translate(locale, 'backup.error.missingTable', { name }))
  }
  return value
}

const validHabitType = new Set(['boolean', 'numeric', 'timed'])
const validPriority = new Set(['high', 'med', 'low'])

const assertTask = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isString(value.title) || !isBoolean(value.done) || !validPriority.has(String(value.priority))) {
    throw new Error(translate(locale, 'backup.error.task'))
  }
}

const assertHabit = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isString(value.name) || !validHabitType.has(String(value.type))) {
    throw new Error(translate(locale, 'backup.error.habit'))
  }
}

const assertHabitLog = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isNumber(value.habitId) || !isString(value.date) || !isBoolean(value.completed)) {
    throw new Error(translate(locale, 'backup.error.habitLog'))
  }
}

const assertNote = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isString(value.title) || !isString(value.body)) {
    throw new Error(translate(locale, 'backup.error.note'))
  }
}

const assertFocusSession = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isNumber(value.minutes) || !isString(value.date)) {
    throw new Error(translate(locale, 'backup.error.focus'))
  }
}

const assertMood = (value: unknown, locale: Locale): void => {
  if (!isRecord(value) || !isString(value.date) || !isNumber(value.level) || value.level < 1 || value.level > 5) {
    throw new Error(translate(locale, 'backup.error.mood'))
  }
}

/** Schema validation with precise, user-facing errors. */
export function assertBackup(value: unknown, locale: Locale = 'en'): BackupPayload {
  if (!isRecord(value) || value.app !== 'monolith' || !isRecord(value.data)) {
    throw new Error(translate(locale, 'backup.error.notBackup'))
  }
  const data = value.data
  const checks: Array<[string, (row: unknown, locale: Locale) => void]> = [
    ['tasks', assertTask],
    ['habits', assertHabit],
    ['habitLogs', assertHabitLog],
    ['notes', assertNote],
    ['focusSessions', assertFocusSession],
    ['moodLogs', assertMood],
  ]
  checks.forEach(([table, assert]) => {
    assertArray(data[table], table, locale).forEach((row) => assert(row, locale))
  })

  const preferences = isRecord(value.preferences) ? value.preferences : {}
  const theme: ThemeId = preferences.theme === 'oled' ? 'oled' : 'emerald'
  const restDays = Array.isArray(preferences.restDays)
    ? preferences.restDays.filter(isString)
    : []
  const profileName = isString(preferences.profileName) ? preferences.profileName.trim().slice(0, 24) : ''
  const backupLocale = normalizeLocale(preferences.locale) ?? locale

  return {
    app: 'monolith',
    version: isNumber(value.version) ? value.version : BACKUP_VERSION,
    exportedAt: isString(value.exportedAt) ? value.exportedAt : new Date().toISOString(),
    data: data as unknown as BackupData,
    preferences: { theme, restDays, profileName, locale: backupLocale },
  }
}

export function parseBackup(text: string, locale: Locale = 'en'): BackupPayload {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(translate(locale, 'backup.error.invalidJson'))
  }
  return assertBackup(parsed, locale)
}

export async function restoreSnapshot(payload: BackupPayload): Promise<void> {
  await db.transaction(
    'rw',
    [db.tasks, db.habits, db.habitLogs, db.notes, db.focusSessions, db.moodLogs],
    async () => {
      await Promise.all([
        db.tasks.clear(),
        db.habits.clear(),
        db.habitLogs.clear(),
        db.notes.clear(),
        db.focusSessions.clear(),
        db.moodLogs.clear(),
      ])
      const { data } = payload
      if (data.tasks.length) await db.tasks.bulkAdd(data.tasks)
      if (data.habits.length) await db.habits.bulkAdd(data.habits)
      if (data.habitLogs.length) await db.habitLogs.bulkAdd(data.habitLogs)
      if (data.notes.length) await db.notes.bulkAdd(data.notes)
      if (data.focusSessions.length) await db.focusSessions.bulkAdd(data.focusSessions)
      if (data.moodLogs.length) await db.moodLogs.bulkAdd(data.moodLogs)
    },
  )
  writeRestDays(payload.preferences.restDays)
  writeProfileName(payload.preferences.profileName)
  writeLocale(payload.preferences.locale)
}
