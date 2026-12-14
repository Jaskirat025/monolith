import { db, type Habit, type HabitLog } from '../../db/database'
import { translate, type Locale } from '../../i18n'
import { unitLabel } from '../../i18n/units'

export interface HabitTick {
  completed: boolean
  value: number
}

const isComplete = (habit: Habit, value: number): boolean =>
  habit.type === 'boolean' ? value >= 1 : value >= habit.target

export const habitLogFor = async (habitId: number, date: string): Promise<HabitLog | undefined> =>
  db.habitLogs.where('[habitId+date]').equals([habitId, date]).first()

export const progressFor = (habit: Habit, log?: HabitLog): number => {
  const value = log?.value ?? 0
  const target = habit.target || 1
  return Math.min(1, Math.max(0, value / target))
}

export async function setHabitValue(
  habit: Habit,
  date: string,
  value: number,
): Promise<HabitTick> {
  if (!habit.id) return { completed: false, value: 0 }
  const rounded = Math.max(0, Math.round(value * 10) / 10)
  const completed = isComplete(habit, rounded)
  const existing = await habitLogFor(habit.id, date)
  if (existing?.id) {
    await db.habitLogs.update(existing.id, { value: rounded, completed, updatedAt: Date.now() })
  } else {
    await db.habitLogs.add({
      habitId: habit.id,
      date,
      value: rounded,
      completed,
      updatedAt: Date.now(),
    })
  }
  return { completed, value: rounded }
}

export async function toggleHabit(habit: Habit, date: string): Promise<HabitTick> {
  const existing = await habitLogFor(habit.id as number, date)
  if (habit.type === 'boolean') {
    const next = existing?.completed ? 0 : 1
    return setHabitValue(habit, date, next)
  }
  if (existing?.completed) return setHabitValue(habit, date, 0)
  return setHabitValue(habit, date, habit.target)
}

export async function stepHabit(habit: Habit, date: string, direction: 1 | -1): Promise<HabitTick> {
  const existing = await habitLogFor(habit.id as number, date)
  const current = existing?.value ?? 0
  const next = Math.max(0, Math.round((current + direction * habit.step) * 10) / 10)
  return setHabitValue(habit, date, next)
}

/** Human label for a habit, e.g. "6 / 8 glasses" or "25 / 30 min". */
export const habitLabel = (habit: Habit, log?: HabitLog, locale: Locale = 'en'): string => {
  const value = log?.value ?? 0
  if (habit.type === 'boolean') {
    return log?.completed ? translate(locale, 'habit.completed') : translate(locale, 'habit.notYet')
  }
  const format = (amount: number) => (Number.isInteger(amount) ? `${amount}` : amount.toFixed(1))
  if (habit.unit === 'min' && habit.target >= 60) {
    return `${format(value / 60)} / ${format(habit.target / 60)} ${translate(locale, 'units.hourShort')}`
  }
  if (habit.unit === 'min') {
    return `${Math.round(value)} / ${habit.target} ${unitLabel('min', locale)}`
  }
  return `${format(value)} / ${format(habit.target)} ${unitLabel(habit.unit, locale)}`.trim()
}
