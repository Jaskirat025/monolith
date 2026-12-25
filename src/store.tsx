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
  readAmbientSound,
  readBlockedApps,
  readBool,
  readEmergencyUnlocks,
  readJSON,
  readMonolithMinutes,
  readOnboarded,
  readProfileName,
  readTheme,
  writeAmbientSound,
  writeBlockedApps,
  writeBool,
  writeEmergencyUnlocks,
  writeJSON,
  writeMonolithMinutes,
  writeOnboarded,
  writeProfileName,
  writeString,
  type AmbientSoundId,
  type ThemeId,
} from './utils/storage'
import { playChime, primeAudio } from './utils/sound'
import { startAmbientSound, stopAmbientSound } from './utils/ambientAudio'
import { isDemoMode } from './utils/demo'
import {
  getNativePermissionStatus,
  isNativeAndroid,
  nativeStartFocus,
  nativeStopFocus,
  requestNativeNotificationPermission,
  syncNativeSettings,
  type NativePermissionStatus,
} from './utils/native'
import {
  createTranslator,
  readLocale,
  writeLocale,
  type Locale,
  type TFunction,
  type TPFunction,
} from './i18n'

export type TabId = 'today' | 'tasks' | 'habits' | 'notes'
export type ShareMode = 'week' | 'year' | 'pledge' | 'receipt'

export interface TimerMeta {
  title: string
  taskId: number | null
  habitId: number | null
  /** Deep Focus seal: blocks apps on Android, requires slow unlock to end. */
  monolith?: boolean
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

export interface CaptureDraft {
  text: string
  nonce: number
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
  shareMode: ShareMode | null
  setShareMode: (mode: ShareMode | null) => void
  cardOpen: boolean
  setCardOpen: (open: boolean) => void
  captureDraft: CaptureDraft | null
  queueCapture: (text: string) => void
  clearCapture: () => void
  timer: TimerState
  startTimer: (minutes: number, meta: TimerMeta) => void
  pauseTimer: () => void
  resumeTimer: () => void
  resetTimer: () => void
  stopTimer: () => void
  isTimerFor: (taskId: number) => boolean
  startMonolithMode: (minutesOverride?: number) => void
  ambientSound: AmbientSoundId
  setAmbientSound: (kind: AmbientSoundId) => void
  monolithMinutes: number
  setMonolithMinutes: (minutes: number) => void
  silenceMonolith: boolean
  setSilenceMonolith: (value: boolean) => void
  blockDuringFocus: boolean
  setBlockDuringFocus: (value: boolean) => void
  blockedApps: string[]
  setBlockedApps: (apps: string[]) => void
  emergencyUnlocks: number
  setEmergencyUnlocks: (count: number) => void
  permissions: NativePermissionStatus
  refreshPermissions: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

interface LoadedTimer {
  state: TimerState
  expired: TimerState | null
}

const loadTimer = (): LoadedTimer => {
  const stored = readJSON<TimerState | null>(STORAGE_KEYS.timer, null)
  if (!stored) return { state: idleTimer(), expired: null }
  if (stored.status === 'running' && stored.endsAt) {
    const remaining = Math.round((stored.endsAt - Date.now()) / 1000)
    if (remaining <= 0) return { state: idleTimer(stored.duration, stored.meta), expired: stored }
    return { state: { ...stored, remaining }, expired: null }
  }
  return { state: stored, expired: null }
}

const WEB_PERMISSIONS: NativePermissionStatus = {
  accessibility: false,
  notificationPolicy: false,
  notifications: true,
}

export function AppProvider({ children }: { children: ReactNode }) {
  const demo = useMemo(() => isDemoMode(), [])
  const [tab, setTabState] = useState<TabId>('today')
  const [theme, setThemeState] = useState<ThemeId>(() => readTheme())
  const [locale, setLocaleState] = useState<Locale>(() => readLocale())
  const { t, tp } = useMemo(() => createTranslator(locale), [locale])
  const [profileName, setProfileNameState] = useState(() => readProfileName())
  const [onboarded, setOnboarded] = useState(() => demo || readOnboarded())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [ambientOpen, setAmbientOpen] = useState(false)
  const [shareMode, setShareMode] = useState<ShareMode | null>(null)
  const [cardOpen, setCardOpen] = useState(false)
  const [captureDraft, setCaptureDraft] = useState<CaptureDraft | null>(null)

  const loadedRef = useRef<LoadedTimer | null>(null)
  if (loadedRef.current === null) loadedRef.current = loadTimer()
  const [timer, setTimer] = useState<TimerState>(() => (loadedRef.current as LoadedTimer).state)
  const completedRecovery = useRef(false)
  const completing = useRef(false)

  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundId>(() => readAmbientSound())
  const [monolithMinutes, setMonolithMinutesState] = useState<number>(() => readMonolithMinutes())
  const [silenceMonolith, setSilenceMonolithState] = useState<boolean>(() =>
    readBool(STORAGE_KEYS.silenceMonolith, true),
  )
  const [blockDuringFocus, setBlockDuringFocusState] = useState<boolean>(() =>
    readBool(STORAGE_KEYS.blockDuringFocus, true),
  )
  const [blockedApps, setBlockedAppsState] = useState<string[]>(() => readBlockedApps())
  const [emergencyUnlocks, setEmergencyUnlocksState] = useState<number>(() => readEmergencyUnlocks())
  const [permissions, setPermissions] = useState<NativePermissionStatus>(
    () => WEB_PERMISSIONS,
  )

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

  const setShareModeSafe = useCallback((mode: ShareMode | null) => setShareMode(mode), [])

  const queueCapture = useCallback((text: string) => {
    setCaptureDraft({ text, nonce: Date.now() + Math.random() })
  }, [])

  const clearCapture = useCallback(() => setCaptureDraft(null), [])

  const setAmbientSound = useCallback((kind: AmbientSoundId) => {
    setAmbientSoundState(kind)
    writeAmbientSound(kind)
  }, [])

  const setMonolithMinutes = useCallback((minutes: number) => {
    const next = [25, 40, 60, 90].includes(minutes) ? minutes : 40
    setMonolithMinutesState(next)
    writeMonolithMinutes(next)
  }, [])

  const setSilenceMonolith = useCallback((value: boolean) => {
    setSilenceMonolithState(value)
    writeBool(STORAGE_KEYS.silenceMonolith, value)
  }, [])

  const setBlockDuringFocus = useCallback((value: boolean) => {
    setBlockDuringFocusState(value)
    writeBool(STORAGE_KEYS.blockDuringFocus, value)
  }, [])

  const setBlockedApps = useCallback((apps: string[]) => {
    const next = Array.from(new Set(apps))
    setBlockedAppsState(next)
    writeBlockedApps(next)
  }, [])

  const setEmergencyUnlocks = useCallback((count: number) => {
    const next = count === 2 ? 2 : 1
    setEmergencyUnlocksState(next)
    writeEmergencyUnlocks(next)
  }, [])

  const refreshPermissions = useCallback(async () => {
    const next = await getNativePermissionStatus()
    setPermissions((previous) =>
      previous.accessibility === next.accessibility &&
      previous.notificationPolicy === next.notificationPolicy &&
      previous.notifications === next.notifications
        ? previous
        : next,
    )
  }, [])

  useEffect(() => {
    void refreshPermissions()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshPermissions()
    }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshPermissions])

  // Keep the native blocker, foreground service and widget labels in sync.
  useEffect(() => {
    void syncNativeSettings({
      blockedApps,
      blockDuringFocus,
      silenceMonolith,
      monolithMinutes,
      unlockHoldMs: 4000,
      emergencyUnlocks,
      labels: {
        blockedTitle: t('blocked.title'),
        blockedBody: t('blocked.body'),
        blockedHold: t('blocked.hold'),
        blockedUnlocking: t('blocked.unlocking'),
        blockedUnlocked: t('blocked.unlocked'),
        blockedEmergency: t('blocked.emergency'),
        blockedEmergencyNone: t('blocked.emergencyNone'),
        blockedBack: t('blocked.back'),
        blockedHome: t('blocked.home'),
        blockedGrace: t('blocked.grace'),
        blockedDone: t('blocked.done'),
        notifRunning: t('ambient.eyebrowActive'),
      },
    })
  }, [blockedApps, blockDuringFocus, silenceMonolith, monolithMinutes, emergencyUnlocks, t])

  // Procedural ambient sound follows the timer state.
  useEffect(() => {
    if (timer.status === 'running' && ambientSound !== 'off') startAmbientSound(ambientSound)
    else stopAmbientSound()
  }, [timer.status, ambientSound])

  useEffect(
    () => () => {
      stopAmbientSound()
    },
    [],
  )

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
        monolith: Boolean(state.meta.monolith),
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

  // A session that finished while the app was closed is still recorded.
  useEffect(() => {
    const expired = loadedRef.current?.expired
    if (!expired || completedRecovery.current) return
    completedRecovery.current = true
    void completeSession(expired)
  }, [completeSession])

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

  // Mirror the running timer into the Android foreground service + app blocker.
  useEffect(() => {
    if (timer.status === 'running' && timer.endsAt) {
      void nativeStartFocus({
        endsAt: timer.endsAt,
        durationSeconds: timer.duration,
        title: timer.meta.title || t('common.deepWork'),
        monolith: Boolean(timer.meta.monolith),
      })
      return () => {
        void nativeStopFocus()
      }
    }
    void nativeStopFocus()
    return undefined
  }, [timer.status, timer.endsAt, timer.duration, timer.meta.monolith, timer.meta.title, t])

  const startTimer = useCallback((minutes: number, meta: TimerMeta) => {
    primeAudio()
    if (isNativeAndroid()) void requestNativeNotificationPermission()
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
    if (isNativeAndroid()) void requestNativeNotificationPermission()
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

  const startMonolithMode = useCallback(
    (minutesOverride?: number) => {
      const minutes = minutesOverride && minutesOverride > 0 ? minutesOverride : monolithMinutes
      startTimer(minutes, {
        title: t('common.deepWork'),
        taskId: null,
        habitId: null,
        monolith: true,
      })
      setAmbientOpen(true)
    },
    [monolithMinutes, startTimer, t],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey
      if (meta && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
      if (event.key === 'Escape') {
        const sealed = timer.status !== 'idle' && Boolean(timer.meta.monolith)
        if (!sealed) setAmbientOpen((open) => (open ? false : open))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [timer.status, timer.meta.monolith])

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
      shareMode,
      setShareMode: setShareModeSafe,
      cardOpen,
      setCardOpen,
      captureDraft,
      queueCapture,
      clearCapture,
      timer,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      stopTimer,
      isTimerFor,
      startMonolithMode,
      ambientSound,
      setAmbientSound,
      monolithMinutes,
      setMonolithMinutes,
      silenceMonolith,
      setSilenceMonolith,
      blockDuringFocus,
      setBlockDuringFocus,
      blockedApps,
      setBlockedApps,
      emergencyUnlocks,
      setEmergencyUnlocks,
      permissions,
      refreshPermissions,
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
      shareMode,
      setShareModeSafe,
      cardOpen,
      captureDraft,
      queueCapture,
      clearCapture,
      timer,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      stopTimer,
      isTimerFor,
      startMonolithMode,
      ambientSound,
      setAmbientSound,
      monolithMinutes,
      setMonolithMinutes,
      silenceMonolith,
      setSilenceMonolith,
      blockDuringFocus,
      setBlockDuringFocus,
      blockedApps,
      setBlockedApps,
      emergencyUnlocks,
      setEmergencyUnlocks,
      permissions,
      refreshPermissions,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
