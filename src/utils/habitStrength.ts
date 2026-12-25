/**
 * Gentle, Loop-style habit strength: a slow-moving weighted average of daily
 * completion instead of an all-or-nothing streak. It fades gradually on missed
 * days and can be restored with a single weekly "repair" for yesterday.
 */
import { db, type Habit, type HabitLog } from '../db/database'
import { addDays, daysBetween, fromKey, toKey } from './date'

const DECAY = 0.95
const HORIZON_DAYS = 365

const dayProgress = (habit: Habit, log: HabitLog | undefined): number => {
  const value = log?.value ?? 0
  if (habit.type === 'boolean') return log?.completed || value >= 1 ? 1 : 0
  const target = habit.target || 1
  return Math.min(1, Math.max(0, value / target))
}

/** Returns 0–1 habit strength. Newly created habits build up fast, old ones fade slowly. */
export function habitStrength(habit: Habit, logs: HabitLog[], today = toKey(new Date())): number {
  const createdKey = toKey(new Date(habit.createdAt))
  const start = fromKey(createdKey > today ? today : createdKey)
  const end = fromKey(today)
  const age = Math.max(0, daysBetween(start, end))
  const windowStart = Math.max(0, age - (HORIZON_DAYS - 1))
  const byDate = new Map<string, HabitLog>()
  logs.forEach((log) => {
    if (log.habitId === habit.id) byDate.set(log.date, log)
  })

  let numerator = 0
  let denominator = 0
  for (let offset = windowStart; offset <= age; offset += 1) {
    const date = addDays(start, offset)
    const daysAgo = age - offset
    const weight = Math.pow(DECAY, daysAgo)
    denominator += weight
    numerator += weight * dayProgress(habit, byDate.get(toKey(date)))
  }
  return denominator > 0 ? Math.min(1, Math.max(0, numerator / denominator)) : 0
}

export interface RepairResult {
  repaired: boolean
  reason?: 'already' | 'tooEarly' | 'recent' | 'missing'
}

/** Whether yesterday can still be repaired (one repair per habit per rolling week). */
export function canRepairYesterday(habit: Habit, logs: HabitLog[], today = toKey(new Date())): boolean {
  if (!habit.id) return false
  const yesterday = toKey(addDays(fromKey(today), -1))
  if (toKey(new Date(habit.createdAt)) > yesterday) return false
  const yLog = logs.find((log) => log.habitId === habit.id && log.date === yesterday)
  if (yLog?.completed) return false
  const cutoff = toKey(addDays(fromKey(yesterday), -6))
  const recentRepair = logs.some(
    (log) => log.habitId === habit.id && log.repaired && log.date >= cutoff && log.date <= today,
  )
  return !recentRepair
}

/** Marks yesterday complete with the `repaired` flag, rebuilding streak and strength gently. */
export async function repairYesterday(habit: Habit, logs: HabitLog[], today = toKey(new Date())): Promise<RepairResult> {
  if (!habit.id) return { repaired: false, reason: 'missing' }
  const yesterdayDate = addDays(fromKey(today), -1)
  const yesterday = toKey(yesterdayDate)
  if (toKey(new Date(habit.createdAt)) > yesterday) return { repaired: false, reason: 'tooEarly' }
  const existing = logs.find((log) => log.habitId === habit.id && log.date === yesterday)
  if (existing?.completed) return { repaired: false, reason: 'already' }
  const cutoff = toKey(addDays(yesterdayDate, -6))
  const recentRepair = logs.some(
    (log) => log.habitId === habit.id && log.repaired && log.date >= cutoff && log.date <= today,
  )
  if (recentRepair) return { repaired: false, reason: 'recent' }
  const value = habit.type === 'boolean' ? 1 : habit.target
  if (existing?.id) {
    await db.habitLogs.update(existing.id, { value, completed: true, repaired: true, updatedAt: Date.now() })
  } else {
    await db.habitLogs.add({
      habitId: habit.id,
      date: yesterday,
      value,
      completed: true,
      repaired: true,
      updatedAt: Date.now(),
    })
  }
  return { repaired: true }
}
