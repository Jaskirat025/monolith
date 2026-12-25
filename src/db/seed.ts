import { db, type FocusSession, type Habit, type HabitLog, type MoodLog, type Note, type Task } from './database'
import { addDays, toKey, todayKey } from '../utils/date'
import { STORAGE_KEYS, readString, writeRestDays, writeString } from '../utils/storage'
import { isDemoMode } from '../utils/demo'
import { sampleContent } from '../i18n/sample'
import type { Locale } from '../i18n'

const DAY = 86_400_000

/** Deterministic PRNG so the sample content is identical on every device. */
const mulberry32 = (seed: number) => {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const dayAt = (offset: number, hour = 9, minute = 0): Date => {
  const date = addDays(new Date(), offset)
  date.setHours(hour, minute, 0, 0)
  return date
}

const keyAt = (offset: number): string => toKey(addDays(new Date(), offset))

async function seedSampleContent(locale: Locale): Promise<void> {
  const sample = sampleContent(locale)
  const random = mulberry32(20261214)
  const now = Date.now()
  const today = keyAt(0)

  const tasks: Array<Omit<Task, 'id'>> = [
    {
      title: sample.tasks[0].title,
      notes: sample.tasks[0].notes,
      done: false,
      priority: 'high',
      tags: sample.tasks[0].tags,
      due: today,
      time: null,
      recurrence: null,
      parentId: null,
      order: 0,
      createdAt: now - DAY * 2,
      completedAt: null,
      focusMinutes: 25,
      focusSessions: 1,
    },
    {
      title: sample.tasks[1].title,
      notes: sample.tasks[1].notes,
      done: false,
      priority: 'med',
      tags: sample.tasks[1].tags,
      due: today,
      time: '18:00',
      recurrence: null,
      parentId: null,
      order: 1,
      createdAt: now - DAY * 3,
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.tasks[2].title,
      notes: sample.tasks[2].notes,
      done: true,
      priority: 'low',
      tags: sample.tasks[2].tags,
      due: today,
      time: null,
      recurrence: null,
      parentId: null,
      order: 2,
      createdAt: now - DAY * 4,
      completedAt: dayAt(0, 9, 12).getTime(),
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.tasks[3].title,
      notes: sample.tasks[3].notes,
      done: false,
      priority: 'med',
      tags: sample.tasks[3].tags,
      due: keyAt(1),
      time: '18:00',
      recurrence: null,
      parentId: null,
      order: 3,
      createdAt: now - DAY,
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.tasks[4].title,
      notes: sample.tasks[4].notes,
      done: false,
      priority: 'low',
      tags: sample.tasks[4].tags,
      due: keyAt(1),
      time: null,
      recurrence: null,
      parentId: null,
      order: 4,
      createdAt: now - DAY,
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.tasks[5].title,
      notes: sample.tasks[5].notes,
      done: false,
      priority: 'high',
      tags: sample.tasks[5].tags,
      due: keyAt(-1),
      time: null,
      recurrence: null,
      parentId: null,
      order: 5,
      createdAt: now - DAY * 5,
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.tasks[6].title,
      notes: sample.tasks[6].notes,
      done: true,
      priority: 'low',
      tags: sample.tasks[6].tags,
      due: keyAt(-1),
      time: null,
      recurrence: null,
      parentId: null,
      order: 6,
      createdAt: now - DAY * 6,
      completedAt: dayAt(-1, 17, 40).getTime(),
      focusMinutes: 25,
      focusSessions: 1,
    },
  ]

  const taskIds = (await db.tasks.bulkAdd(tasks as Task[], { allKeys: true })) as number[]
  const parentId = taskIds[0]

  await db.tasks.bulkAdd([
    {
      title: sample.subtasks[0],
      notes: '',
      done: true,
      priority: 'med',
      tags: sample.tasks[0].tags,
      due: today,
      time: null,
      recurrence: null,
      parentId,
      order: 0,
      createdAt: now - DAY * 2,
      completedAt: dayAt(-1, 15, 20).getTime(),
      focusMinutes: 0,
      focusSessions: 0,
    },
    {
      title: sample.subtasks[1],
      notes: '',
      done: false,
      priority: 'med',
      tags: sample.tasks[0].tags,
      due: today,
      time: null,
      recurrence: null,
      parentId,
      order: 1,
      createdAt: now - DAY * 2,
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    },
  ] as Task[])

  const habits: Array<Omit<Habit, 'id'>> = [
    {
      name: sample.habits[0],
      icon: 'droplet',
      type: 'numeric',
      target: 8,
      unit: 'glasses',
      step: 1,
      order: 0,
      createdAt: now - DAY * 220,
      archived: false,
    },
    {
      name: sample.habits[1],
      icon: 'book',
      type: 'timed',
      target: 30,
      unit: 'min',
      step: 5,
      order: 1,
      createdAt: now - DAY * 200,
      archived: false,
    },
    {
      name: sample.habits[2],
      icon: 'lotus',
      type: 'boolean',
      target: 1,
      unit: '',
      step: 1,
      order: 2,
      createdAt: now - DAY * 180,
      archived: false,
    },
    {
      name: sample.habits[3],
      icon: 'run',
      type: 'numeric',
      target: 5,
      unit: 'km',
      step: 0.5,
      order: 3,
      createdAt: now - DAY * 150,
      archived: false,
    },
    {
      name: sample.habits[4],
      icon: 'hourglass',
      type: 'timed',
      target: 180,
      unit: 'min',
      step: 25,
      order: 4,
      createdAt: now - DAY * 130,
      archived: false,
    },
  ]

  const habitIds = (await db.habits.bulkAdd(habits as Habit[], { allKeys: true })) as number[]

  const logs: Array<Omit<HabitLog, 'id'>> = []
  const pushLog = (habitId: number, offset: number, value: number, completed: boolean) => {
    logs.push({
      habitId,
      date: keyAt(-offset),
      value,
      completed,
      updatedAt: dayAt(-offset, 21, 0).getTime(),
    })
  }

  habits.forEach((habit, index) => {
    const createdOffset = Math.round((now - habit.createdAt) / DAY)
    for (let offset = createdOffset; offset >= 0; offset -= 1) {
      const recent = offset <= 27
      const roll = random()
      // The last four weeks are a clean streak, so the sample opens on a strong run.
      let completed = recent ? true : roll < 0.84
      // One intentional miss inside the recent window: a freeze protects the streak.
      if (offset === 11) completed = false

      let value = 0
      if (habit.type === 'boolean') {
        value = completed ? 1 : 0
      } else if (habit.type === 'timed') {
        value = completed
          ? Math.round(habit.target * (0.9 + random() * 0.25))
          : Math.round(habit.target * (0.4 + random() * 0.4))
      } else {
        value = completed
          ? habit.target
          : Math.round(habit.target * (0.3 + random() * 0.5) * 2) / 2
      }

      // Leave two habits partially done today so the Today screen shows progress.
      if (offset === 0 && index === 0) pushLog(habitIds[index], offset, 6, false)
      else if (offset === 0 && index === 1) pushLog(habitIds[index], offset, 25, false)
      else pushLog(habitIds[index], offset, value, completed)
    }
  })

  await db.habitLogs.bulkAdd(logs as HabitLog[])

  const noteDates = [0, -1, -4, -6, -8, -11, -14, -17]
  const noteCreated = [-2, -3, -4, -6, -8, -11, -14, -17]
  const notePinned = [true, false, false, false, false, true, false, false]
  const notes: Array<Omit<Note, 'id'>> = sample.notes.map((note, index) => ({
    title: note.title,
    body: note.body,
    tags: note.tags,
    pinned: notePinned[index] ?? false,
    date: keyAt(noteDates[index] ?? 0),
    createdAt: now + DAY * (noteCreated[index] ?? 0),
    updatedAt: now + DAY * (noteCreated[index] ?? 0),
  }))

  await db.notes.bulkAdd(notes as Note[])

  const moods: Array<Omit<MoodLog, 'id'>> = [4, 3, 5, 4, 4, 2, 3, 4, 5, 4].map((level, index) => ({
    date: keyAt(-index),
    level: level as MoodLog['level'],
  }))
  await db.moodLogs.bulkAdd(moods as MoodLog[])

  const sessions: Array<Omit<FocusSession, 'id'>> = [
    {
      taskId: taskIds[0],
      habitId: null,
      title: sample.sessions[0],
      minutes: 25,
      startedAt: dayAt(0, 9, 30).getTime(),
      endedAt: dayAt(0, 9, 55).getTime(),
      date: today,
    },
    {
      taskId: taskIds[5],
      habitId: null,
      title: sample.sessions[1],
      minutes: 25,
      startedAt: dayAt(0, 11, 0).getTime(),
      endedAt: dayAt(0, 11, 25).getTime(),
      date: today,
    },
    {
      taskId: taskIds[6],
      habitId: null,
      title: sample.sessions[2],
      minutes: 25,
      startedAt: dayAt(-1, 17, 15).getTime(),
      endedAt: dayAt(-1, 17, 40).getTime(),
      date: keyAt(-1),
    },
    {
      taskId: taskIds[0],
      habitId: habitIds[4],
      title: sample.sessions[3],
      minutes: 50,
      startedAt: dayAt(-2, 8, 30).getTime(),
      endedAt: dayAt(-2, 9, 20).getTime(),
      date: keyAt(-2),
    },
  ]
  await db.focusSessions.bulkAdd(sessions as FocusSession[])

  writeRestDays([keyAt(-21)])
}

/** Removes all content but keeps theme, profile and sync credentials. */
export async function clearAllData(): Promise<void> {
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
    },
  )
  writeRestDays([])
}

/** Fills the app with sample content for exploring every screen. */
export async function loadSampleData(locale: Locale = 'en'): Promise<void> {
  await clearAllData()
  await seedSampleContent(locale)
}

let demoSeeding: Promise<void> | null = null

/**
 * Public demo: seeds the isolated demo database once per local day.
 * The promise is shared so React StrictMode double-effects cannot seed twice.
 */
export function ensureDemoData(locale: Locale): Promise<void> {
  if (!isDemoMode()) return Promise.resolve()
  if (demoSeeding) return demoSeeding
  demoSeeding = (async () => {
    const today = todayKey()
    const seeded = readString(STORAGE_KEYS.demoSeed)
    const count = await db.tasks.count()
    if (seeded === today && count > 0) return
    await loadSampleData(locale)
    writeString(STORAGE_KEYS.demoSeed, today)
  })().finally(() => {
    demoSeeding = null
  })
  return demoSeeding
}
