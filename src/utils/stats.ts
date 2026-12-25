import type { FocusSession, Habit, HabitLog, MoodLog, Task } from '../db/database'
import { computeStreak, buildActivityIndex, type DayActivity } from './streakEngine'
import { addDays, daysBetween, fromKey, startOfWeek, toKey } from './date'

export interface WrappedInput {
  tasks: Task[]
  habits: Habit[]
  logs: HabitLog[]
  moods: MoodLog[]
  sessions: FocusSession[]
  restDays: string[]
}

export interface HeatCell {
  date: string
  level: 0 | 1 | 2
  rest: boolean
  future: boolean
}

export interface WrappedStats {
  period: 'week' | 'year'
  year: number
  startKey: string
  endKey: string
  tasksClosed: number
  habitCompletions: number
  activeDays: number
  focusMinutes: number
  focusSessions: number
  bestStreak: number
  consistency: number
  topHabit: string | null
  moodAvg: number | null
  /** 53 × 7 cells, Monday-first, ending with the current week. */
  yearGrid: HeatCell[]
  /** 7 cells for the current week. */
  weekCells: HeatCell[]
}

export function computeWrappedStats(input: WrappedInput, period: 'week' | 'year', now = new Date()): WrappedStats {
  const { tasks, habits, logs, moods, sessions, restDays } = input
  const today = toKey(now)
  const weekStart = startOfWeek(now)
  const start = period === 'week' ? weekStart : new Date(now.getFullYear(), 0, 1)
  const end = period === 'week' ? addDays(weekStart, 6) : new Date(now.getFullYear(), 11, 31)
  const startKey = toKey(start)
  const endKey = toKey(end)
  const lastCounted = endKey < today ? endKey : today
  const active = habits.filter((habit) => !habit.archived)

  const index = buildActivityIndex({ habits: active, logs, tasks, moods, restDays })
  const restSet = new Set(restDays)

  const focusByDay = new Map<string, number>()
  let focusMinutes = 0
  let focusSessions = 0
  sessions.forEach((session) => {
    if (session.date < startKey || session.date > endKey) return
    focusMinutes += session.minutes
    focusSessions += 1
    focusByDay.set(session.date, (focusByDay.get(session.date) ?? 0) + session.minutes)
  })

  let tasksClosed = 0
  tasks.forEach((task) => {
    if (!task.done || !task.completedAt) return
    const key = toKey(new Date(task.completedAt))
    if (key >= startKey && key <= endKey) tasksClosed += 1
  })

  let habitCompletions = 0
  const habitCounts = new Map<number, number>()
  logs.forEach((log) => {
    if (!log.completed || log.date < startKey || log.date > endKey) return
    habitCompletions += 1
    habitCounts.set(log.habitId, (habitCounts.get(log.habitId) ?? 0) + 1)
  })

  let activeDays = 0
  let ratioSum = 0
  let ratioDays = 0
  const totalDays = Math.max(0, daysBetween(fromKey(startKey), fromKey(lastCounted)))
  for (let offset = 0; offset <= totalDays; offset += 1) {
    const key = toKey(addDays(fromKey(startKey), offset))
    const day: DayActivity | undefined = index.get(key)
    const isActive = (day?.level ?? 0) > 0 || (focusByDay.get(key) ?? 0) > 0
    if (isActive) activeDays += 1
    if (day && day.habitsTotal > 0) {
      ratioSum += day.ratio
      ratioDays += 1
    }
    if (day && day.mood) {
      // mood handled below through the mood average
    }
  }

  const periodMoods = moods.filter((mood) => mood.date >= startKey && mood.date <= endKey)
  const moodAvg =
    periodMoods.length > 0
      ? Math.round((periodMoods.reduce((sum, mood) => sum + mood.level, 0) / periodMoods.length) * 10) / 10
      : null

  let topHabit: string | null = null
  let topCount = 0
  habitCounts.forEach((count, habitId) => {
    if (count > topCount) {
      const habit = habits.find((entry) => entry.id === habitId)
      if (habit) {
        topHabit = habit.name
        topCount = count
      }
    }
  })

  const streak = computeStreak({ habits: active, logs, tasks, restDays, today })

  const cellFor = (date: string): HeatCell => {
    const day = index.get(date)
    return {
      date,
      level: (day?.level ?? 0) as 0 | 1 | 2,
      rest: restSet.has(date),
      future: date > today,
    }
  }

  // 53 Monday-first weeks ending with the current week.
  const gridStart = addDays(weekStart, -52 * 7)
  const yearGrid: HeatCell[] = []
  for (let i = 0; i < 53 * 7; i += 1) {
    yearGrid.push(cellFor(toKey(addDays(gridStart, i))))
  }

  const weekCells: HeatCell[] = []
  for (let i = 0; i < 7; i += 1) {
    weekCells.push(cellFor(toKey(addDays(weekStart, i))))
  }

  return {
    period,
    year: now.getFullYear(),
    startKey,
    endKey,
    tasksClosed,
    habitCompletions,
    activeDays,
    focusMinutes,
    focusSessions,
    bestStreak: streak.best,
    consistency: ratioDays > 0 ? ratioSum / ratioDays : 0,
    topHabit,
    moodAvg,
    yearGrid,
    weekCells,
  }
}

/** ISO-like week number (1–53) for the given date. */
export function weekNumber(date: Date): number {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = (target.getDay() + 6) % 7
  target.setDate(target.getDate() - day + 3)
  const firstThursday = new Date(target.getFullYear(), 0, 4)
  const firstDay = (firstThursday.getDay() + 6) % 7
  firstThursday.setDate(firstThursday.getDate() - firstDay + 3)
  return 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86_400_000))
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
