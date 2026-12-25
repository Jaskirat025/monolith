import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronDown,
  Check,
  CornerDownLeft,
  Flame,
  Lock,
  Moon,
  Plus,
  QrCode,
  ReceiptText,
  Share2,
  Sparkles,
  Timer,
} from 'lucide-react'
import { toast } from 'sonner'
import { db, type Habit, type Priority, type Task } from '../../db/database'
import type { MessageKey } from '../../i18n'
import { TaskCard } from '../tasks/TaskCard'
import { TaskSheet } from '../tasks/TaskSheet'
import { rescheduleTask, revertTaskStates, toggleTask } from '../tasks/taskActions'
import { HabitRing } from '../habits/HabitRing'
import { HABIT_ICONS } from '../habits/habitIcons'
import { habitLabel, progressFor, stepHabit, toggleHabit } from '../habits/habitActions'
import { computeStreak } from '../../utils/streakEngine'
import { defaultPriority, parseOmni } from '../../utils/omniParser'
import { iconForHabit } from '../../utils/habitIcon'
import {
  addDays,
  formatMinutes,
  isSunday,
  startOfWeek,
  toKey,
  todayKey,
} from '../../utils/date'
import { MOOD_KEYS } from '../../utils/moods'
import { readRestDays } from '../../utils/storage'
import { celebrate } from '../../utils/celebrate'
import { playChime, primeAudio } from '../../utils/sound'
import { useApp } from '../../store'

const greetingKey = (hour: number): MessageKey =>
  hour < 12 ? 'greeting.morning' : hour < 18 ? 'greeting.afternoon' : 'greeting.evening'

const sortTasks = (a: Task, b: Task): number => {
  if (a.done !== b.done) return a.done ? 1 : -1
  return a.order - b.order
}

export function TodayView() {
  const {
    startTimer,
    setAmbientOpen,
    setTab,
    profileName,
    t,
    tp,
    locale,
    startMonolithMode,
    monolithMinutes,
    setShareMode,
    setCardOpen,
    captureDraft,
    clearCapture,
  } = useApp()
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [] as Task[])
  const habits = useLiveQuery(() => db.habits.orderBy('order').toArray(), [], [] as Habit[])
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], [])
  const moods = useLiveQuery(() => db.moodLogs.toArray(), [], [])
  const sessions = useLiveQuery(() => db.focusSessions.toArray(), [], [])

  const [omni, setOmni] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTask, setSheetTask] = useState<Task | null>(null)
  const [reviewOpen, setReviewOpen] = useState(() => isSunday(new Date()))
  const omniRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!captureDraft) return
    setOmni(captureDraft.text)
    clearCapture()
    window.setTimeout(() => omniRef.current?.focus(), 60)
  }, [captureDraft, clearCapture])

  const today = todayKey()
  const tomorrow = toKey(addDays(new Date(), 1))
  const restDays = useMemo(() => readRestDays(), [])

  const parsed = useMemo(() => parseOmni(omni, new Date(), locale), [omni, locale])
  const activeHabits = habits.filter((habit) => !habit.archived)

  const todaysTasks = tasks.filter((task) => task.due === today)
  const roots = todaysTasks.filter((task) => task.parentId === null).sort(sortTasks)
  const doneRoots = roots.filter((task) => task.done).length
  const totalRoots = roots.length
  const percent = totalRoots === 0 ? 0 : Math.round((doneRoots / totalRoots) * 100)

  const stripHabits = activeHabits.slice(0, 3)
  const mood = moods.find((entry) => entry.date === today)
  const todaysSessionMinutes = sessions
    .filter((session) => session.date === today)
    .reduce((total, session) => total + session.minutes, 0)

  const weekStart = toKey(startOfWeek(new Date()))
  const weekEnd = toKey(addDays(startOfWeek(new Date()), 7))
  const weekTasks = tasks.filter((task) => {
    if (!task.done || !task.completedAt) return false
    const key = toKey(new Date(task.completedAt))
    return key >= weekStart && key < weekEnd
  }).length
  const weekFocus = sessions
    .filter((session) => session.date >= weekStart && session.date < weekEnd)
    .reduce((total, session) => total + session.minutes, 0)
  const streak = computeStreak({ habits: activeHabits, logs, tasks, restDays })
  const habitsClosedToday = logs.filter((log) => log.date === today && log.completed).length

  const handleToggle = async (task: Task) => {
    const changes = await toggleTask(task)
    const willBeDone = !task.done
    const nextDone = doneRoots + (task.parentId === null ? (willBeDone ? 1 : -1) : 0)
    if (willBeDone && task.parentId === null && totalRoots > 0 && nextDone === totalRoots) {
      playChime('streak')
      celebrate()
      toast.success(t('today.allClosedTitle'), { description: t('today.allClosedDescription') })
      return
    }
    toast(willBeDone ? t('today.taskCompleted') : t('today.taskReopened'), {
      description: task.title,
      action: { label: t('common.undo'), onClick: () => void revertTaskStates(changes) },
    })
  }

  const handleTomorrow = async (task: Task) => {
    const previous = await rescheduleTask(task, tomorrow)
    toast(t('today.movedTomorrow'), {
      description: task.title,
      action: {
        label: t('common.undo'),
        onClick: () => {
          if (task.id) void db.tasks.update(task.id, { due: previous })
        },
      },
    })
  }

  const handleHabitTap = async (habit: Habit) => {
    primeAudio()
    navigator.vibrate?.(6)
    if (habit.type === 'timed') {
      startTimer(25, { title: habit.name, taskId: null, habitId: habit.id ?? null })
      setAmbientOpen(true)
      return
    }
    if (habit.type === 'numeric') {
      const tick = await stepHabit(habit, today, 1)
      if (tick.completed) playChime('tap')
      return
    }
    const tick = await toggleHabit(habit, today)
    if (tick.completed) playChime('tap')
  }

  const handleMood = async (level: number) => {
    const existing = await db.moodLogs.where('date').equals(today).first()
    const value = level as 1 | 2 | 3 | 4 | 5
    if (existing?.id) await db.moodLogs.update(existing.id, { level: value })
    else await db.moodLogs.add({ date: today, level: value })
    playChime('tap')
  }

  const submitOmni = async () => {
    if (!parsed.title && parsed.kind !== 'focus') {
      toast.error(t('today.addTitleFirst'))
      return
    }

    if (parsed.kind === 'focus') {
      primeAudio()
      startTimer(parsed.focusMinutes, {
        title: parsed.title || t('common.deepWork'),
        taskId: null,
        habitId: null,
      })
      setAmbientOpen(true)
      setOmni('')
      return
    }

    if (parsed.kind === 'note') {
      const id = await db.notes.add({
        title: parsed.title,
        body: '',
        tags: parsed.tags,
        pinned: false,
        date: today,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      toast(t('today.noteCaptured'), {
        description: parsed.title,
        action: {
          label: t('common.undo'),
          onClick: () => {
            void db.notes.delete(id)
          },
        },
      })
      setOmni('')
      return
    }

    if (parsed.kind === 'habit') {
      const draft = parsed.habit
      const id = await db.habits.add({
        name: parsed.title,
        icon: iconForHabit(parsed.title),
        type: draft?.type ?? 'boolean',
        target: draft?.target ?? 1,
        unit: draft?.unit ?? '',
        step: draft?.step ?? 1,
        order: activeHabits.length,
        createdAt: Date.now(),
        archived: false,
      })
      toast.success(t('common.habitCreated'), {
        description: habitLabel(
          {
            name: parsed.title,
            icon: iconForHabit(parsed.title),
            type: draft?.type ?? 'boolean',
            target: draft?.target ?? 1,
            unit: draft?.unit ?? '',
            step: draft?.step ?? 1,
            order: 0,
            createdAt: Date.now(),
            archived: false,
          },
          undefined,
          locale,
        ),
        action: {
          label: t('common.undo'),
          onClick: () => {
            void db.habits.delete(id)
          },
        },
      })
      setOmni('')
      return
    }

    const priority: Priority = defaultPriority(parsed)
    const id = await db.tasks.add({
      title: parsed.title,
      notes: '',
      done: false,
      priority,
      tags: parsed.tags,
      due: parsed.date ?? today,
      time: parsed.time,
      recurrence: parsed.recurrence,
      parentId: null,
      order: tasks.length,
      createdAt: Date.now(),
      completedAt: null,
      focusMinutes: 0,
      focusSessions: 0,
    })
    toast.success(t('common.taskAdded'), {
      description: parsed.tokens.length > 0 ? parsed.tokens.map((token) => token.label).join(' · ') : parsed.title,
      action: {
        label: t('common.undo'),
        onClick: () => {
          void db.tasks.delete(id)
        },
      },
    })
    setOmni('')
  }

  const moveUnfinished = async () => {
    const unfinished = roots.filter((task) => !task.done)
    if (unfinished.length === 0) {
      toast(t('today.nothingToMove'), { description: t('today.nothingToMoveDesc') })
      return
    }
    await Promise.all(unfinished.map((task) => rescheduleTask(task, tomorrow)))
    toast(tp('today.tasksMoved', unfinished.length), {
      action: {
        label: t('common.undo'),
        onClick: () => {
          void Promise.all(unfinished.map((task) => rescheduleTask(task, today)))
        },
      },
    })
  }

  const now = new Date()

  return (
    <section className="view">
      <header className="view-head">
        <div>
          <p className="view-greeting">
            {t(greetingKey(now.getHours()))}
            {profileName ? `, ${profileName}` : ''}
          </p>
          <h1 className="view-title">{t('common.today')}</h1>
          <p className="view-sub">
            {t('today.progress', { done: doneRoots, total: totalRoots, percent })}
          </p>
        </div>
      </header>

      <div className="monolith-cta">
        <div className="monolith-cta-copy">
          <span className="monolith-cta-eyebrow">
            <Lock size={12} strokeWidth={1.9} /> {t('today.monolithTitle')}
          </span>
          <p className="monolith-cta-body">
            {t('today.monolithBody', { minutes: monolithMinutes })}
          </p>
        </div>
        <button
          type="button"
          className="btn btn--primary monolith-cta-btn"
          onClick={() => startMonolithMode()}
        >
          {t('today.startMonolith', { minutes: monolithMinutes })}
        </button>
        <div className="monolith-cta-links">
          <button type="button" className="quick-action" onClick={() => setShareMode('week')}>
            <Share2 size={13} strokeWidth={1.8} /> {t('today.shareWeek')}
          </button>
          <button type="button" className="quick-action" onClick={() => setShareMode('year')}>
            <Sparkles size={13} strokeWidth={1.8} /> {t('today.shareWrapped')}
          </button>
          <button type="button" className="quick-action" onClick={() => setShareMode('receipt')}>
            <ReceiptText size={13} strokeWidth={1.8} /> {t('today.shareReceipt')}
          </button>
          <button type="button" className="quick-action" onClick={() => setCardOpen(true)}>
            <QrCode size={13} strokeWidth={1.8} /> {t('today.focusCard')}
          </button>
        </div>
      </div>

      <form
        className="omni"
        onSubmit={(event) => {
          event.preventDefault()
          void submitOmni()
        }}
      >
        <div className="omni-row">
          <Plus size={18} strokeWidth={1.6} className="omni-plus" aria-hidden="true" />
          <input
            ref={omniRef}
            className="omni-input"
            value={omni}
            onChange={(event) => setOmni(event.target.value)}
            placeholder={t('today.omniPlaceholder')}
            aria-label={t('today.omniAria')}
            enterKeyHint="done"
          />
          <button type="submit" className="omni-submit" aria-label={t('common.add')}>
            <CornerDownLeft size={15} strokeWidth={1.7} />
          </button>
        </div>
        <AnimatePresence initial={false}>
          {parsed.tokens.length > 0 && (
            <motion.div
              className="omni-tokens"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {parsed.tokens.map((token, index) => (
                <span key={`${token.kind}-${index}`} className={`token token--${token.kind}`}>
                  {token.label}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      <div className="section-head">
        <span className="section-label">{t('nav.habits')}</span>
        <button type="button" className="section-link" onClick={() => setTab('habits')}>
          {t('today.allHabits')}
        </button>
      </div>

      <div className="habit-strip">
        {stripHabits.map((habit) => {
          const log = logs.find((entry) => entry.habitId === habit.id && entry.date === today)
          const Icon = HABIT_ICONS[habit.icon]
          const complete = Boolean(log?.completed)
          return (
            <motion.button
              key={habit.id}
              type="button"
              className={`habit-tile${complete ? ' is-complete' : ''}`}
              onClick={() => void handleHabitTap(habit)}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              <span className="tile-top">
                <Icon size={19} strokeWidth={1.5} className="tile-icon" />
                <HabitRing progress={progressFor(habit, log)} complete={complete} />
              </span>
              <span className="tile-name">{habit.name}</span>
              <span className="tile-sub">{habitLabel(habit, log, locale)}</span>
            </motion.button>
          )
        })}
        {stripHabits.length === 0 && (
          <button type="button" className="habit-tile habit-tile--empty" onClick={() => setTab('habits')}>
            <span className="tile-name">{t('today.noHabits')}</span>
            <span className="tile-sub">{t('today.noHabitsSub')}</span>
          </button>
        )}
      </div>

      <div className="section-head">
        <span className="section-label">{t('today.inSchedule')}</span>
        {todaysSessionMinutes > 0 && (
          <span className="section-metric">
            <Timer size={12} strokeWidth={1.7} /> {formatMinutes(todaysSessionMinutes)}
          </span>
        )}
      </div>

      <div className="stack">
        {roots.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            subtasks={tasks.filter((child) => child.parentId === task.id)}
            onOpen={(next) => {
              setSheetTask(next)
              setSheetOpen(true)
            }}
            onToggle={(next) => void handleToggle(next)}
            onTomorrow={(next) => void handleTomorrow(next)}
          />
        ))}
        {roots.length === 0 && (
          <div className="empty-card">
            <Sparkles size={18} strokeWidth={1.5} />
            <p>{t('today.noTasks')}</p>
          </div>
        )}
      </div>

      <div className="mood-card">
        <div className="mood-head">
          <span className="section-label">{t('today.checkIn')}</span>
          <span className="mood-current">
            {mood ? t(MOOD_KEYS[mood.level - 1]) : t('today.notLogged')}
          </span>
        </div>
        <div className="mood-options">
          {MOOD_KEYS.map((labelKey, index) => {
            const active = mood?.level === index + 1
            const label = t(labelKey)
            return (
              <button
                key={labelKey}
                type="button"
                className={`mood-option${active ? ' is-active' : ''}`}
                onClick={() => void handleMood(index + 1)}
                aria-pressed={active}
              >
                <span className="mood-bars" aria-hidden="true">
                  {[0, 1, 2].map((bar) => (
                    <span key={bar} style={{ height: 4 + bar * 3 + index * 1.5 }} />
                  ))}
                </span>
                <span className="mood-label">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className={`review-card${reviewOpen ? ' is-open' : ''}`}>
        <button type="button" className="review-head" onClick={() => setReviewOpen((open) => !open)}>
          <span className="review-title">
            <Flame size={15} strokeWidth={1.6} /> {t('today.weeklyReview')}
            {isSunday(now) && <span className="review-tag">{t('today.sunday')}</span>}
          </span>
          <ChevronDown size={16} strokeWidth={1.7} className="review-chevron" />
        </button>
        <AnimatePresence initial={false}>
          {reviewOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="review-grid">
                <div className="review-stat">
                  <span className="review-value">{weekTasks}</span>
                  <span className="review-label">{t('today.tasksClosed')}</span>
                </div>
                <div className="review-stat">
                  <span className="review-value">{formatMinutes(weekFocus)}</span>
                  <span className="review-label">{t('common.deepWork')}</span>
                </div>
                <div className="review-stat">
                  <span className="review-value">{streak.best}d</span>
                  <span className="review-label">{t('today.bestStreak')}</span>
                </div>
              </div>
              <button type="button" className="btn btn--outline review-action" onClick={() => void moveUnfinished()}>
                <Moon size={15} strokeWidth={1.6} /> {t('today.moveUnfinished')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="today-footnote">
        <Check size={12} strokeWidth={2} />{' '}
        {t('today.footnote', {
          streak: streak.current,
          habits: tp('count.habitsClosed', habitsClosedToday),
        })}
      </p>

      <TaskSheet
        open={sheetOpen}
        task={sheetTask}
        subtasks={sheetTask?.id ? tasks.filter((task) => task.parentId === sheetTask.id) : []}
        onClose={() => setSheetOpen(false)}
      />
    </section>
  )
}
