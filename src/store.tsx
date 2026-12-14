import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { toast } from 'sonner'
import { db } from './db/database'
import { todayKey } from './utils/date'
import {
  STORAGE_KEYS,
  readJSON,
  readOnboarded,
  readProfileName,
  readTheme,
  writeJSON,
  writeOnboarded,
  writeProfileName,
  writeString,
  type ThemeId,
} from './utils/storage'
import { playChime, primeAudio } from './utils/sound'
import {
  createTranslator,
  readLocale,
  writeLocale,
  type Locale,
  type TFunction,
  type TPFunction,
} from './i18n'

export type TabId = 'today' | 'tasks' | 'habits' | 'notes'

export interface TimerMeta {
  title: string
  taskId: number | null
  habitId: number | null
}

export type TimerStatus = 'idle' | 'running' | 'paused'

export interface TimerState {
  status: TimerStatus
  /** Total session length in seconds. */
  duration: number
  /** Seconds left. */
  remaining: number
  /** Epoch ms when the running session ends. */
  endsAt: number | null
  startedAt: number | null
  meta: TimerMeta
  /** Increments on every completed session so the UI can react. */
  completed: number
}

const DEFAULT_DURATION = 25 * 60

const idleTimer = (duration = DEFAULT_DURATION, meta?: TimerMeta): TimerState => ({
  status: 'idle',
  duration,
  remaining: duration,
  endsAt: null,
  startedAt: null,
  meta: meta ?? { title: '', taskId: null, habitId: null },
  completed: 0,
})

interface AppContextValue {
  tab: TabId
  setTab: (tab: TabId) => void
  theme: ThemeId
  setTheme: (theme: ThemeId) => void
  locale: Locale
  setLocale: (locale: Locale) => void
  t: TFunction
  tp: TPFunction
  profileName: string
  setProfileName: (name: string) => void
  onboarded: boolean
  completeOnboarding: (name: string) => void
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  ambientOpen: boolean
  setAmbientOpen: (open: boolean) => void
  timer: TimerState
  startTimer: (minutes: number, meta: TimerMeta) => void
  pauseTimer: () => void
  resumeTimer: () => void
  resetTimer: () => void
  stopTimer: () => void
  isTimerFor: (taskId: number) => boolean
}

const AppContext = createContext<AppContextValue | null>(null)

const loadTimer = (): TimerState => {
  const stored = readJSON<TimerState | null>(STORAGE_KEYS.timer, null)
  if (!stored) return idleTimer()
  if (stored.status === 'running' && stored.endsAt) {
    const remaining = Math.round((stored.endsAt - Date.now()) / 1000)
    if (remaining <= 0) return idleTimer(stored.duration, stored.meta)
    return { ...stored, remaining }
  }
  return stored
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<TabId>('today')
  const [theme, setThemeState] = useState<ThemeId>(() => readTheme())
  const [locale, setLocaleState] = useState<Locale>(() => readLocale())
  const { t, tp } = useMemo(() => createTranslator(locale), [locale])
  const [profileName, setProfileNameState] = useState(() => readProfileName())
  const [onboarded, setOnboarded] = useState(() => readOnboarded())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [ambientOpen, setAmbientOpen] = useState(false)
  const [timer, setTimer] = useState<TimerState>(() => loadTimer())
  const completing = useRef(false)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'oled' ? '#080909' : '#0E1E1B')
  }, [theme])

  useEffect(() => {
    writeLocale(locale)
    const meta = document.querySelector('meta[name="description"]')
    meta?.setAttribute('content', t('meta.description'))
  }, [locale, t])

  useEffect(() => {
    writeJSON(STORAGE_KEYS.timer, timer)
  }, [timer])

  const setTab = useCallback((next: TabId) => {
    setTabState(next)
    window.scrollTo({ top: 0 })
  }, [])

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next)
    writeString(STORAGE_KEYS.theme, next)
  }, [])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    writeLocale(next)
  }, [])

  const setProfileName = useCallback((name: string) => {
    const next = name.trim().slice(0, 24)
    setProfileNameState(next)
    writeProfileName(next)
  }, [])

  const completeOnboarding = useCallback((name: string) => {
    const next = name.trim().slice(0, 24)
    setProfileNameState(next)
    writeProfileName(next)
    writeOnboarded(true)
    setOnboarded(true)
  }, [])

  const completeSession = useCallback(async (state: TimerState) => {
    if (completing.current) return
    completing.current = true
    const minutes = Math.max(1, Math.round(state.duration / 60))
    const endedAt = Date.now()
    try {
      const title = state.meta.title || t('common.deepWork')
      await db.focusSessions.add({
        taskId: state.meta.taskId,
        habitId: state.meta.habitId,
        title,
        minutes,
        startedAt: state.startedAt ?? endedAt - state.duration * 1000,
        endedAt,
        date: todayKey(),
      })

      if (state.meta.taskId) {
        const task = await db.tasks.get(state.meta.taskId)
        if (task) {
          await db.tasks.update(task.id as number, {
            focusMinutes: task.focusMinutes + minutes,
            focusSessions: task.focusSessions + 1,
          })
        }
      }

      if (state.meta.habitId) {
        const habit = await db.habits.get(state.meta.habitId)
        if (habit) {
          const key = todayKey()
          const log = await db.habitLogs.where('[habitId+date]').equals([habit.id as number, key]).first()
          const nextValue = (log?.value ?? 0) + minutes
          const completed = nextValue >= habit.target
          if (log?.id) {
            await db.habitLogs.update(log.id, { value: nextValue, completed, updatedAt: endedAt })
          } else {
            await db.habitLogs.add({
              habitId: habit.id as number,
              date: key,
              value: nextValue,
              completed,
              updatedAt: endedAt,
            })
          }
        }
      }

      playChime('complete')
      toast.success(t('focus.completedTitle'), {
        description: t('focus.completedDescription', { title, minutes }),
      })
    } catch {
      toast.error(t('focus.saveError'))
    } finally {
      completing.current = false
      setAmbientOpen(false)
      setTimer((current) => ({
        ...idleTimer(current.duration, current.meta),
        completed: current.completed + 1,
      }))
    }
  }, [t])

  useEffect(() => {
    if (timer.status !== 'running' || !timer.endsAt) return
    const tick = () => {
      const endsAt = timer.endsAt as number
      const remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000))
      if (remaining <= 0) {
        void completeSession(timer)
        return
      }
      setTimer((current) =>
        current.status === 'running' && current.remaining !== remaining
          ? { ...current, remaining }
          : current,
      )
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [timer, completeSession])

  const startTimer = useCallback((minutes: number, meta: TimerMeta) => {
    primeAudio()
    const seconds = Math.max(1, Math.round(minutes * 60))
    setTimer((current) => ({
      status: 'running',
      duration: seconds,
      remaining: seconds,
      endsAt: Date.now() + seconds * 1000,
      startedAt: Date.now(),
      meta,
      completed: current.completed,
    }))
  }, [])

  const pauseTimer = useCallback(() => {
    setTimer((current) => {
      if (current.status !== 'running' || !current.endsAt) return current
      const remaining = Math.max(0, Math.round((current.endsAt - Date.now()) / 1000))
      return { ...current, status: 'paused', remaining, endsAt: null }
    })
  }, [])

  const resumeTimer = useCallback(() => {
    primeAudio()
    setTimer((current) => {
      if (current.status !== 'paused') return current
      return {
        ...current,
        status: 'running',
        endsAt: Date.now() + current.remaining * 1000,
        startedAt: current.startedAt ?? Date.now(),
      }
    })
  }, [])

  const resetTimer = useCallback(() => {
    setTimer((current) => idleTimer(current.duration, current.meta))
  }, [])

  const stopTimer = useCallback(() => {
    setAmbientOpen(false)
    setTimer((current) => idleTimer(current.duration, current.meta))
  }, [])

  const isTimerFor = useCallback(
    (taskId: number) =>
      timer.status !== 'idle' && timer.meta.taskId === taskId,
    [timer],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey
      if (meta && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
      if (event.key === 'Escape') {
        setAmbientOpen((open) => (open ? false : open))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      tab,
      setTab,
      theme,
      setTheme,
      locale,
      setLocale,
      t,
      tp,
      profileName,
      setProfileName,
      onboarded,
      completeOnboarding,
      paletteOpen,
      setPaletteOpen,
      settingsOpen,
      setSettingsOpen,
      ambientOpen,
      setAmbientOpen,
      timer,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      stopTimer,
      isTimerFor,
    }),
    [
      tab,
      setTab,
      theme,
      setTheme,
      locale,
      setLocale,
      t,
      tp,
      profileName,
      setProfileName,
      onboarded,
      completeOnboarding,
      paletteOpen,
      settingsOpen,
      ambientOpen,
      timer,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      stopTimer,
      isTimerFor,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
