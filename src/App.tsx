import { useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { Flame, Settings as SettingsIcon, Snowflake } from 'lucide-react'
import { AppProvider, useApp } from './store'
import { db, type Habit, type Task } from './db/database'
import { computeStreak } from './utils/streakEngine'
import { headerDate } from './utils/date'
import { readRestDays } from './utils/storage'
import { MonolithLogo } from './components/ui/MonolithLogo'
import { BottomNav } from './components/ui/BottomNav'
import { CommandPalette } from './components/ui/CommandPalette'
import { MonolithToaster } from './components/ui/Toast'
import { AmbientFocus } from './components/AmbientFocus'
import { TodayView } from './features/today/TodayView'
import { TasksView } from './features/tasks/TasksView'
import { HabitsView } from './features/habits/HabitsView'
import { NotesView } from './features/notes/NotesView'
import { Onboarding } from './features/onboarding/Onboarding'
import { SettingsView } from './features/settings/SettingsView'

function AppHeader() {
  const { tab, setTab, setSettingsOpen, locale, t, tp } = useApp()
  const habits = useLiveQuery(() => db.habits.toArray(), [], [] as Habit[])
  const logs = useLiveQuery(() => db.habitLogs.toArray(), [], [])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [] as Task[])

  const streak = useMemo(
    () =>
      computeStreak({
        habits: habits.filter((habit) => !habit.archived),
        logs,
        tasks,
        restDays: readRestDays(),
      }),
    [habits, logs, tasks],
  )

  return (
    <header className="app-header">
      <button type="button" className="app-brand" onClick={() => setTab('today')} aria-label={t('header.homeAria')}>
        <MonolithLogo size={25} withWordmark />
      </button>
      <div className="header-actions">
        <button
          type="button"
          className="status-pill"
          onClick={() => setTab(tab === 'habits' ? 'today' : 'habits')}
          aria-label={t('header.streakAria', {
            days: tp('count.activeDays', streak.current),
            freezes: tp('count.freezesAvailable', streak.freezes),
          })}
        >
          <Flame size={13} strokeWidth={1.7} className="status-icon" />
          <span className="status-main">
            {tab === 'habits'
              ? t('header.streak', { days: streak.current })
              : headerDate(new Date(), locale)}
          </span>
          <i className="status-sep" aria-hidden="true" />
          {tab === 'habits' ? (
            <>
              <Snowflake size={13} strokeWidth={1.7} className="status-icon" />
              <span className="status-main">{tp('count.freezes', streak.freezes)}</span>
            </>
          ) : (
            <span className="status-main status-mono">{streak.current}d</span>
          )}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setSettingsOpen(true)}
          aria-label={t('settings.title')}
        >
          <SettingsIcon size={19} strokeWidth={1.6} />
        </button>
      </div>
    </header>
  )
}

function Shell() {
  const { tab, settingsOpen, setSettingsOpen, setTab, setPaletteOpen, startTimer, setAmbientOpen, t } = useApp()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const action = params.get('action')
    if (!action) return
    if (action === 'focus') {
      startTimer(25, { title: t('common.deepWork'), taskId: null, habitId: null })
      setAmbientOpen(true)
    } else if (action === 'habits') {
      setTab('habits')
    } else if (action === 'tasks') {
      setTab('tasks')
    } else {
      setTab('today')
      if (action === 'task') setPaletteOpen(true)
    }
    window.history.replaceState({}, '', window.location.pathname)
  }, [setTab, setPaletteOpen, startTimer, setAmbientOpen, t])

  return (
    <div className="app">
      <AppHeader />
      <main className="app-main">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === 'today' && <TodayView />}
          {tab === 'tasks' && <TasksView />}
          {tab === 'habits' && <HabitsView />}
          {tab === 'notes' && <NotesView />}
        </motion.div>
      </main>
      <BottomNav />
      <AmbientFocus />
      <CommandPalette />
      <SettingsView open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}

function Root() {
  const { onboarded } = useApp()
  if (!onboarded) return <Onboarding />
  return <Shell />
}

export default function App() {
  return (
    <AppProvider>
      <Root />
      <MonolithToaster />
    </AppProvider>
  )
}
