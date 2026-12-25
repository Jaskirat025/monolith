import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Lock, Pause, Play, RotateCcw, Share2, X } from 'lucide-react'
import { useApp } from '../store'
import { db } from '../db/database'
import { formatClock, todayKey } from '../utils/date'
import type { AmbientSoundId } from '../utils/storage'
import { MonolithLogo } from './ui/MonolithLogo'
import { SlowUnlock, type SlowUnlockAction } from './SlowUnlock'

const RADIUS = 132
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const SOUNDS: AmbientSoundId[] = ['off', 'brown', 'rain', 'fire', 'drone']

/** Full-screen, distraction-free deep work surface. */
export function AmbientFocus() {
  const {
    ambientOpen,
    setAmbientOpen,
    timer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    stopTimer,
    startTimer,
    ambientSound,
    setAmbientSound,
    setShareMode,
    t,
  } = useApp()
  const [unlockAction, setUnlockAction] = useState<SlowUnlockAction | null>(null)
  const sessionsToday = useLiveQuery(
    () => db.focusSessions.where('date').equals(todayKey()).count(),
    [],
    0,
  )

  const running = timer.status === 'running'
  const paused = timer.status === 'paused'
  const active = running || paused
  const monolith = Boolean(timer.meta.monolith)
  const progress = timer.duration > 0 ? timer.remaining / timer.duration : 0

  useEffect(() => {
    if (!ambientOpen || timer.status === 'idle') setUnlockAction(null)
  }, [ambientOpen, timer.status])

  const requestUnlock = (action: SlowUnlockAction) => {
    if (monolith && active) setUnlockAction(action)
    else if (action === 'pause') pauseTimer()
    else if (action === 'reset') resetTimer()
    else if (action === 'end') stopTimer()
    else setAmbientOpen(false)
  }

  const confirmUnlock = () => {
    const action = unlockAction
    setUnlockAction(null)
    if (action === 'pause') pauseTimer()
    else if (action === 'reset') resetTimer()
    else if (action === 'end') stopTimer()
    else if (action === 'close') setAmbientOpen(false)
  }

  const cycleMinutes = Math.round(timer.duration / 60)

  return (
    <>
      <AnimatePresence>
        {ambientOpen && (
          <motion.div
            className="ambient"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            role="dialog"
            aria-modal="true"
            aria-label={t('ambient.aria')}
          >
            <div className="ambient-top">
              <MonolithLogo size={22} withWordmark />
              <button
                type="button"
                className="icon-btn"
                onClick={() => requestUnlock('close')}
                aria-label={t('ambient.closeAria')}
              >
                <X size={20} strokeWidth={1.6} />
              </button>
            </div>

            <div className="ambient-body">
              <span className="ambient-eyebrow">
                {active ? t('ambient.eyebrowActive') : t('ambient.eyebrowIdle')}
              </span>

              {monolith ? (
                <span className="ambient-monolith-badge">
                  <Lock size={12} strokeWidth={1.9} />
                  {t('ambient.monolith')}
                </span>
              ) : null}

              <div className={`ambient-ring${running ? ' is-running' : ''}`}>
                <svg viewBox="0 0 300 300" width="100%" height="100%" aria-hidden="true">
                  <circle className="ambient-track" cx="150" cy="150" r={RADIUS} fill="none" strokeWidth="1" />
                  <motion.circle
                    className="ambient-value"
                    cx="150"
                    cy="150"
                    r={RADIUS}
                    fill="none"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - progress) }}
                    transition={{ duration: 0.6, ease: 'linear' }}
                    transform="rotate(-90 150 150)"
                  />
                </svg>
                <div className="ambient-time">
                  <span className="ambient-clock">{formatClock(timer.remaining)}</span>
                  <span className="ambient-caption">
                    {t('ambient.sessionToday', {
                      number: Math.max(1, sessionsToday + (active ? 1 : 0)),
                    })}
                  </span>
                </div>
              </div>

              <h2 className="ambient-title">{timer.meta.title || t('common.deepWork')}</h2>
              <p className="ambient-sub">
                {t('ambient.sub', { minutes: cycleMinutes })}
              </p>

              <div className="ambient-controls">
                <button
                  type="button"
                  className="ambient-secondary"
                  onClick={() => requestUnlock('reset')}
                  aria-label={t('ambient.resetAria')}
                >
                  <RotateCcw size={17} strokeWidth={1.7} />
                </button>

                {timer.status === 'idle' ? (
                  <button
                    type="button"
                    className="ambient-primary"
                    onClick={() => startTimer(cycleMinutes, timer.meta)}
                    aria-label={t('ambient.startAria')}
                  >
                    <Play size={22} strokeWidth={1.8} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ambient-primary"
                    onClick={() => (running ? requestUnlock('pause') : resumeTimer())}
                    aria-label={running ? t('ambient.pauseAria') : t('ambient.resumeAria')}
                  >
                    {running ? (
                      <Pause size={22} strokeWidth={1.8} fill="currentColor" />
                    ) : (
                      <Play size={22} strokeWidth={1.8} fill="currentColor" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  className="ambient-secondary"
                  onClick={() => requestUnlock('end')}
                  aria-label={t('ambient.endAria')}
                >
                  <X size={17} strokeWidth={1.7} />
                </button>
              </div>

              <div className="ambient-sounds" role="group" aria-label={t('ambient.soundLabel')}>
                {SOUNDS.map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    className={`sound-chip${ambientSound === kind ? ' is-active' : ''}`}
                    onClick={() => setAmbientSound(kind)}
                    aria-pressed={ambientSound === kind}
                  >
                    {t(`sound.${kind}`)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="ambient-pledge"
                onClick={() => setShareMode('pledge')}
              >
                <Share2 size={14} strokeWidth={1.8} />
                {t('ambient.pledge')}
              </button>

              <p className="ambient-foot">
                {paused
                  ? t('ambient.paused')
                  : monolith && active
                    ? t('ambient.monolithFoot')
                    : t('ambient.idleFoot')}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <SlowUnlock
        action={unlockAction}
        onCancel={() => setUnlockAction(null)}
        onConfirm={confirmUnlock}
      />
    </>
  )
}
