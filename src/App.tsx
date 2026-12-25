import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { motion } from 'motion/react'
import { FlaskConical, Flame, Settings as SettingsIcon, Snowflake, X } from 'lucide-react'
import { AppProvider, useApp } from './store'
import { db, type Habit, type Task } from './db/database'
import { computeStreak } from './utils/streakEngine'
import { headerDate } from './utils/date'
import { STORAGE_KEYS, readBool, readRestDays, writeBool } from './utils/storage'
import { demoCleanUrl, isDemoMode } from './utils/demo'
import { ensureDemoData } from './db/seed'
import {
  addNativeActionListener,
  getNativePendingAction,
  type NativePendingAction,
} from './utils/native'
import { MonolithLogo } from './components/ui/MonolithLogo'
import { BottomNav } from './components/ui/BottomNav'
import { CommandPalette } from './components/ui/CommandPalette'
import { MonolithToaster } from './components/ui/Toast'
import { AmbientFocus } from './components/AmbientFocus'
import { ShareCardSheet } from './components/ShareCardSheet'
import { MonolithCardSheet } from './components/MonolithCardSheet'
import { WidgetSync } from './components/WidgetSync'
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

function DemoBanner() {
  const { t } = useApp()
  const demo = isDemoMode()
  const [dismissed, setDismissed] = useState(() =>
    readBool(STORAGE_KEYS.demoBannerDismissed, false),
  )
  if (!demo || dismissed) return null
  return (
    <div className="demo-banner" role="status">
      <span className="demo-badge">
        <FlaskConical size={12} strokeWidth={1.9} /> {t('demo.badge')}
      </span>
      <p className="demo-banner-copy">{t('demo.banner')}</p>
      <button
        type="button"
        className="btn btn--outline btn--sm demo-banner-cta"
        onClick={() => window.location.assign(demoCleanUrl() || '/')}
      >
        {t('demo.openApp')}
      </button>
      <button
        type="button"
        className="icon-btn demo-banner-close"
        aria-label={t('demo.dismiss')}
        onClick={() => {
          writeBool(STORAGE_KEYS.demoBannerDismissed, true)
          setDismissed(true)
        }}
      >
        <X size={15} strokeWidth={1.7} />
      </button>
    </div>
  )
}

function Shell() {
  const {
    tab,
    settingsOpen,
    setSettingsOpen,
    setTab,
    setPaletteOpen,
    startTimer,
    setAmbientOpen,
    startMonolithMode,
    queueCapture,
    setShareMode,
    t,
  } = useApp()

  const handleNativeAction = useCallback(
    (pending: NativePendingAction) => {
      const minutes =
        pending.min && Number.isFinite(pending.min) && pending.min > 0
          ? Math.min(240, Math.round(pending.min))
          : undefined
      switch (pending.action) {
        case 'share':
        case 'capture':
          setTab('today')
          queueCapture(pending.text ?? '')
          break
        case 'monolith':
          setTab('today')
          startMonolithMode(minutes)
          break
        case 'focus':
          setTab('today')
          startTimer(minutes ?? 25, {
            title: t('common.deepWork'),
            taskId: null,
            habitId: null,
          })
          setAmbientOpen(true)
          break
        case 'wrapped':
          setTab('today')
          setShareMode('year')
          break
        case 'receipt':
          setTab('today')
          setShareMode('receipt')
          break
        case 'habits':
          setTab('habits')
          break
        case 'tasks':
          setTab('tasks')
          break
        default:
          setTab('today')
      }
    },
    [queueCapture, setAmbientOpen, setShareMode, setTab, startMonolithMode, startTimer, t],
  )

  // Native share target, widget / quick-tile launches and deep links.
  useEffect(() => {
    let disposed = false
    let remove: (() => void) | undefined
    void addNativeActionListener((pending) => {
      if (!disposed) handleNativeAction(pending)
    }).then((handle) => {
      if (!handle) return
      if (disposed) void handle.remove()
      else remove = () => void handle.remove()
    })
    void getNativePendingAction().then((pending) => {
      if (!disposed && pending) handleNativeAction(pending)
    })
    return () => {
      disposed = true
      remove?.()
    }
  }, [handleNativeAction])

  // URL entry points: ?action=monolith&min=40, ?action=focus&monolith=1,
  // ?action=wrapped, ?action=receipt, ?capture=... / ?text=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const action = params.get('action')
    const wrapped = params.get('wrapped') === '1'
    const captureParam = params.has('capture') || params.has('text')
    const monolithFlag = params.get('monolith') === '1'
    if (!action && !wrapped && !captureParam && !monolithFlag) return

    const rawMin = Number.parseInt(params.get('min') ?? '', 10)
    const minutes =
      Number.isFinite(rawMin) && rawMin > 0 ? Math.min(240, Math.max(1, rawMin)) : undefined

    if (action === 'monolith' || monolithFlag) {
      setTab('today')
      startMonolithMode(minutes)
    } else if (action === 'focus') {
      setTab('today')
      startTimer(minutes ?? 25, {
        title: t('common.deepWork'),
        taskId: null,
        habitId: null,
      })
      setAmbientOpen(true)
    } else if (action === 'wrapped' || wrapped) {
      setTab('today')
      setShareMode('year')
    } else if (action === 'receipt') {
      setTab('today')
      setShareMode('receipt')
    } else if (action === 'habits') {
      setTab('habits')
    } else if (action === 'tasks') {
      setTab('tasks')
    } else if (action === 'share' || captureParam) {
      setTab('today')
      queueCapture(params.get('capture') ?? params.get('text') ?? '')
    } else {
      setTab('today')
      if (action === 'task') setPaletteOpen(true)
    }

    // Strip only handled entry params; keep demo, lang and any other params.
    ;['action', 'min', 'monolith', 'wrapped', 'capture', 'text'].forEach((key) =>
      params.delete(key),
    )
    const query = params.toString()
    window.history.replaceState(
      {},
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`,
    )
  }, [
    queueCapture,
    setAmbientOpen,
    setPaletteOpen,
    setShareMode,
    setTab,
    startMonolithMode,
    startTimer,
    t,
  ])

  return (
    <div className="app">
      <DemoBanner />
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
      <ShareCardSheet />
      <MonolithCardSheet />
      <SettingsView open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <WidgetSync />
    </div>
  )
}

function Root() {
  const { onboarded, locale, t } = useApp()
  const demo = isDemoMode()
  const [demoReady, setDemoReady] = useState(!demo)

  useEffect(() => {
    if (!demo) return
    let cancelled = false
    void ensureDemoData(locale).finally(() => {
      if (!cancelled) setDemoReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [demo, locale])

  if (!onboarded) return <Onboarding />
  if (!demoReady) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <MonolithLogo size={42} />
        <span>{t('demo.loading')}</span>
      </div>
    )
  }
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
