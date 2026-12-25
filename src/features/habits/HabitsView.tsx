import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { Check, Heart, Minus, Moon, Plus, Snowflake, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Habit } from '../../db/database'
import { buildActivityIndex, computeStreak, habitStreak } from '../../utils/streakEngine'
import { todayKey, toKey, weekDates, weekdayInitials } from '../../utils/date'
import { readRestDays, writeRestDays } from '../../utils/storage'
import { celebrate } from '../../utils/celebrate'
import { playChime, primeAudio } from '../../utils/sound'
import { useApp } from '../../store'
import { Heatmap } from './Heatmap'
import { HabitRing } from './HabitRing'
import { HabitSheet } from './HabitSheet'
import { HABIT_ICONS } from './habitIcons'
import { habitLabel, progressFor, stepHabit, toggleHabit } from './habitActions'
import { canRepairYesterday, habitStrength, repairYesterday } from '../../utils/habitStrength'

export function HabitsView() {
  const { startTimer, setAmbientOpen, t, tp, locale } = useApp()
  const habits = useLiveQuery(() => db.habits.orderBy('order').toArray(), [], [] as Habit[])
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const moods = useLiveQuery(() => db.moodLogs.toArray(), [], [])

  const [restDays, setRestDays] = useState<string[]>(() => readRestDays())
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)

  const today = todayKey()
  const week = weekDates(new Date())
  const weekInitials = weekdayInitials(locale)
  const active = habits.filter((habit) => !habit.archived)

  const streak = useMemo(
    () => computeStreak({ habits: active, logs, tasks, restDays, today }),
    [active, logs, tasks, restDays, today],
  )

  const index = useMemo(
    () => buildActivityIndex({ habits: active, logs, tasks, moods, restDays }),
    [active, logs, tasks, moods, restDays],
  )

  const activeDays = Array.from(index.values()).filter((day) => day.level > 0).length
  const isRestToday = restDays.includes(today)

  const toggleRest = () => {
    const next = isRestToday ? restDays.filter((day) => day !== today) : [...restDays, today]
    setRestDays(next)
    writeRestDays(next)
    toast(isRestToday ? t('habits.restRemoved') : t('habits.restSaved'), {
      description: isRestToday ? t('habits.restRemovedDesc') : t('habits.restSavedDesc'),
    })
  }

  const maybeCelebrate = (habitId: number) => {
    const others = active.filter((habit) => habit.id !== habitId)
    const allClosed = others.every((habit) =>
      logs.some((log) => log.habitId === habit.id && log.date === today && log.completed),
    )
    if (allClosed && others.length > 0) {
      playChime('streak')
      celebrate()
      toast.success(t('habits.allClosedTitle'), {
        description: t('habits.allClosedDesc', { done: active.length, total: active.length }),
      })
    }
  }

  const onToggle = async (habit: Habit) => {
    primeAudio()
    navigator.vibrate?.(6)
    const tick = await toggleHabit(habit, today)
    if (tick.completed) {
      playChime('tap')
      maybeCelebrate(habit.id as number)
    }
  }

  const onStep = async (habit: Habit, direction: 1 | -1) => {
    primeAudio()
    navigator.vibrate?.(4)
    const tick = await stepHabit(habit, today, direction)
    if (tick.completed && direction === 1) {
      playChime('tap')
      maybeCelebrate(habit.id as number)
    }
  }

  const startHabitFocus = (habit: Habit) => {
    startTimer(25, { title: habit.name, taskId: null, habitId: habit.id ?? null })
    setAmbientOpen(true)
  }

  const onRepair = async (habit: Habit) => {
    const result = await repairYesterday(habit, logs, today)
    if (result.repaired) {
      playChime('tap')
      toast.success(t('habits.repairedTitle'), {
        description: t('habits.repairedDesc', { name: habit.name }),
      })
    } else if (result.reason === 'recent') {
      toast.info(t('habits.repairWeekly'))
    } else {
      toast.info(t('habits.repairUnavailable'))
    }
  }

  return (
    <section className="view">
      <header className="view-head view-head--actions">
        <div>
          <h1 className="view-title">{t('nav.habits')}</h1>
          <p className="view-sub">
            {t('habits.subtitle', { percent: Math.round(streak.consistency * 100) })}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn icon-btn--gold"
          aria-label={t('habitSheet.titleNew')}
          onClick={() => {
            setEditing(null)
            setSheetOpen(true)
          }}
        >
          <Plus size={21} strokeWidth={1.7} />
        </button>
      </header>

      <div className="card heatmap-card">
        <div className="card-head">
          <span className="section-label">{t('habits.annualActivity')}</span>
          <span className="card-metric">
            {t('habits.annualMetric', {
              days: tp('count.activeDays', activeDays),
              best: t('habits.bestShort', { days: streak.best }),
            })}
          </span>
        </div>
        <Heatmap index={index} />
      </div>

      <div className="section-head">
        <span className="section-label">{t('habits.today')}</span>
        <button
          type="button"
          className={`rest-toggle${isRestToday ? ' is-active' : ''}`}
          onClick={toggleRest}
          aria-pressed={isRestToday}
        >
          <Moon size={13} strokeWidth={1.7} /> {t('habits.restDay')}
        </button>
      </div>

      <div className="stack">
        {active.map((habit) => {
          const log = logs.find((entry) => entry.habitId === habit.id && entry.date === today)
          const Icon = HABIT_ICONS[habit.icon]
          const completed = Boolean(log?.completed)
          const progress = progressFor(habit, log)
          const currentStreak = habitStreak(habit.id as number, logs, today)
          const strength = habitStrength(habit, logs, today)
          const strengthPercent = Math.round(strength * 100)
          const repairAvailable = canRepairYesterday(habit, logs, today)

          return (
            <motion.article
              key={habit.id}
              className={`habit-card${completed ? ' is-complete' : ''}`}
              layout="position"
            >
              <div className="habit-row">
                <button
                  type="button"
                  className="habit-ident"
                  onClick={() => {
                    setEditing(habit)
                    setSheetOpen(true)
                  }}
                >
                  <span className="habit-icon">
                    <Icon size={19} strokeWidth={1.5} />
                  </span>
                  <span className="habit-info">
                    <span className="habit-name">{habit.name}</span>
                    <span className="habit-sub">{habitLabel(habit, log, locale)}</span>
                  </span>
                </button>

                <div className="habit-controls">
                  {currentStreak > 0 && habit.type !== 'timed' && (
                    <span className="habit-streak">
                      <Check size={11} strokeWidth={2.4} /> {currentStreak}d
                    </span>
                  )}
                  {habit.type === 'boolean' && (
                    <button
                      type="button"
                      className={`habit-toggle${completed ? ' is-on' : ''}`}
                      onClick={() => void onToggle(habit)}
                      aria-pressed={completed}
                      aria-label={
                        completed
                          ? t('habits.incompleteAria', { name: habit.name })
                          : t('common.completeAria', { name: habit.name })
                      }
                    >
                      <HabitRing progress={progress} complete={completed} size={26} />
                    </button>
                  )}
                  {habit.type === 'numeric' && (
                    <div className="stepper">
                      <button
                        type="button"
                        onClick={() => void onStep(habit, -1)}
                        aria-label={t('habits.decreaseAria', { name: habit.name })}
                      >
                        <Minus size={14} strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onStep(habit, 1)}
                        aria-label={t('habits.increaseAria', { name: habit.name })}
                      >
                        <Plus size={14} strokeWidth={2} />
                      </button>
                    </div>
                  )}
                  {habit.type === 'timed' && (
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => startHabitFocus(habit)}>
                      <Timer size={13} strokeWidth={1.7} /> {t('habits.startTimer')}
                    </button>
                  )}
                </div>
              </div>

              <div className="habit-progress" aria-hidden="true">
                <motion.span
                  initial={false}
                  animate={{ width: `${Math.round(progress * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 160, damping: 26 }}
                />
              </div>

              <div className="week-checks">
                {week.map((day, dayIndex) => {
                  const key = toKey(day)
                  const entry = logs.find((log) => log.habitId === habit.id && log.date === key)
                  const state = entry?.completed ? 'on' : (entry?.value ?? 0) > 0 ? 'partial' : 'off'
                  return (
                    <span
                      key={key}
                      className={`week-check week-check--${state}${key === today ? ' is-today' : ''}${
                        key > today ? ' is-future' : ''
                      }`}
                      title={`${weekInitials[dayIndex]} ${day.getDate()}`}
                    >
                      <span className="week-check-letter">{weekInitials[dayIndex]}</span>
                      <span className="week-check-mark">
                        {state === 'on' ? <Check size={10} strokeWidth={3} /> : state === 'partial' ? <i /> : <em />}
                      </span>
                    </span>
                  )
                })}
              </div>

              <div className="habit-strength-row">
                <span className="habit-strength-label">{t('habits.strength')}</span>
                <div
                  className="habit-strength-bar"
                  role="img"
                  aria-label={t('habits.strengthAria', { name: habit.name, percent: strengthPercent })}
                >
                  <span style={{ width: `${strengthPercent}%` }} />
                </div>
                <span className="habit-strength-value">{strengthPercent}%</span>
                {repairAvailable ? (
                  <button
                    type="button"
                    className="habit-repair"
                    onClick={() => void onRepair(habit)}
                    title={t('habits.repairHint')}
                  >
                    <Heart size={11} strokeWidth={1.9} /> {t('habits.repair')}
                  </button>
                ) : null}
              </div>
            </motion.article>
          )
        })}
        {active.length === 0 && (
          <div className="empty-card">
            <Plus size={18} strokeWidth={1.5} />
            <p>{t('habits.empty')}</p>
          </div>
        )}
      </div>

      <p className="view-footnote">
        <Snowflake size={12} strokeWidth={1.8} />{' '}
        {t('habits.footnote', { freezes: tp('count.freezesAvailable', streak.freezes) })}
      </p>

      <HabitSheet open={sheetOpen} habit={editing} onClose={() => setSheetOpen(false)} />
    </section>
  )
}
