import type { Habit, HabitLog, MoodLog, Task } from '../db/database'
import { addDays, daysBetween, fromKey, toKey } from './date'

export interface DayActivity {
  date: string
  habitsDone: number
  habitsTotal: number
  tasksClosed: number
  ratio: number
  /** 0 = empty, 1 = partial, 2 = goal reached */
  level: 0 | 1 | 2
  rest: boolean
  mood: number | null
}

export interface StreakSummary {
  current: number
  best: number
  /** Freezes available right now (max 3). */
  freezes: number
  frozenDays: string[]
  restDays: string[]
  activeDays: number
  /** Average completion across tracked days, 0–1. */
  consistency: number
}

const MAX_FREEZES = 3
const FREEZE_MILESTONE = 7

const isHabitActiveOn = (habit: Habit, dateKey: string): boolean =>
  toKey(new Date(habit.createdAt)) <= dateKey && !habit.archived

/**
 * Global consistency streak with automatic freeze consumption.
 * A day counts when every active habit is completed (or the day is a rest day).
 * Today that is still in progress never breaks the streak.
 */
export function computeStreak(params: {
  habits: Habit[]
  logs: HabitLog[]
  tasks: Task[]
  restDays: string[]
  today?: string
}): StreakSummary {
  const { habits, logs, tasks, restDays } = params
  const today = params.today ?? toKey(new Date())
  const restSet = new Set(restDays)

  const activeDays = new Set<string>()
  logs.forEach((log) => {
    if (log.completed) activeDays.add(log.date)
  })
  tasks.forEach((task) => {
    if (task.done && task.completedAt) activeDays.add(toKey(new Date(task.completedAt)))
  })

  const earliestCandidates = [
    ...habits.map((habit) => toKey(new Date(habit.createdAt))),
    ...logs.map((log) => log.date),
    ...tasks.filter((t) => t.completedAt).map((t) => toKey(new Date(t.completedAt as number))),
  ].sort()

  if (earliestCandidates.length === 0) {
    return {
      current: 0,
      best: 0,
      freezes: 0,
      frozenDays: [],
      restDays,
      activeDays: 0,
      consistency: 0,
    }
  }

  const start = earliestCandidates[0]
  const totalDays = Math.max(0, daysBetween(fromKey(start), fromKey(today)))

  let streak = 0
  let best = 0
  let freezes = 0
  let earned = 0
  let activeCount = 0
  let ratioSum = 0
  let ratioDays = 0
  const frozenDays: string[] = []

  for (let offset = 0; offset <= totalDays; offset += 1) {
    const key = toKey(addDays(fromKey(start), offset))
    const habitsForDay = habits.filter((habit) => isHabitActiveOn(habit, key))
    const done = logs.filter((log) => log.date === key && log.completed).length
    const dayRatio = habitsForDay.length > 0 ? Math.min(1, done / habitsForDay.length) : 0
    if (habitsForDay.length > 0) {
      ratioSum += dayRatio
      ratioDays += 1
    }

    const rest = restSet.has(key)
    const allHabitsClosed = habitsForDay.length > 0 && done >= habitsForDay.length
    const consistent = rest || allHabitsClosed || (habitsForDay.length === 0 && activeDays.has(key))

    if (consistent) {
      streak += 1
      activeCount += 1
      if (streak > best) best = streak
      if (streak % FREEZE_MILESTONE === 0 && earned < MAX_FREEZES + frozenDays.length) {
        earned += 1
        freezes = Math.min(MAX_FREEZES, freezes + 1)
      }
    } else if (key === today) {
      // The day is still open: do not break or extend the streak.
    } else if (freezes > 0) {
      freezes -= 1
      frozenDays.push(key)
    } else {
      streak = 0
      earned = 0
    }
  }

  return {
    current: streak,
    best: best || streak,
    freezes,
    frozenDays,
    restDays,
    activeDays: activeCount,
    consistency: ratioDays > 0 ? ratioSum / ratioDays : 0,
  }
}

/** Consecutive completed days for a single habit. */
export function habitStreak(habitId: number, logs: HabitLog[], today = toKey(new Date())): number {
  const done = new Set(logs.filter((log) => log.habitId === habitId && log.completed).map((log) => log.date))
  let cursor = fromKey(today)
  if (!done.has(today)) {
    cursor = addDays(cursor, -1)
    if (!done.has(toKey(cursor))) return 0
  }
  let streak = 0
  while (done.has(toKey(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

export interface ActivityInput {
  habits: Habit[]
  logs: HabitLog[]
  tasks: Task[]
  moods: MoodLog[]
  restDays: string[]
}

/** Activity index used by the annual heatmap and calendar dots. */
export function buildActivityIndex({
  habits,
  logs,
  tasks,
  moods,
  restDays,
}: ActivityInput): Map<string, DayActivity> {
  const logsByDate = new Map<string, HabitLog[]>()
  logs.forEach((log) => {
    const bucket = logsByDate.get(log.date) ?? []
    bucket.push(log)
    logsByDate.set(log.date, bucket)
  })

  const tasksByDate = new Map<string, number>()
  tasks.forEach((task) => {
    if (!task.done || !task.completedAt) return
    const key = toKey(new Date(task.completedAt))
    tasksByDate.set(key, (tasksByDate.get(key) ?? 0) + 1)
  })

  const moodByDate = new Map<string, number>()
  moods.forEach((mood) => moodByDate.set(mood.date, mood.level))

  const restSet = new Set(restDays)
  const index = new Map<string, DayActivity>()

  let cursor: Date | null = null
  const earliest = logs
    .map((log) => log.date)
    .concat(Array.from(tasksByDate.keys()))
    .sort()[0]
  if (earliest) cursor = fromKey(earliest)

  const today = fromKey(toKey(new Date()))
  while (cursor && cursor.getTime() <= today.getTime()) {
    const key = toKey(cursor)
    const dayLogs = logsByDate.get(key) ?? []
    const habitsForDay = habits.filter((habit) => isHabitActiveOn(habit, key))
    const done = dayLogs.filter((log) => log.completed).length
    const tasksClosed = tasksByDate.get(key) ?? 0
    const ratio = habitsForDay.length > 0 ? Math.min(1, done / habitsForDay.length) : 0
    const level: 0 | 1 | 2 = ratio >= 1 && habitsForDay.length > 0 ? 2 : done > 0 || tasksClosed > 0 ? 1 : 0
    index.set(key, {
      date: key,
      habitsDone: done,
      habitsTotal: habitsForDay.length,
      tasksClosed,
      ratio,
      level: restSet.has(key) && level === 0 ? 1 : level,
      rest: restSet.has(key),
      mood: moodByDate.get(key) ?? null,
    })
    cursor = addDays(cursor, 1)
  }

  return index
}

/** Weekly completion values for the M T W T F S S strip. */
export function weeklyValues(
  habitId: number,
  logs: HabitLog[],
  week: Date[],
): Array<{ completed: boolean; value: number }> {
  return week.map((day) => {
    const key = toKey(day)
    const log = logs.find((entry) => entry.habitId === habitId && entry.date === key)
    return { completed: log?.completed ?? false, value: log?.value ?? 0 }
  })
}
