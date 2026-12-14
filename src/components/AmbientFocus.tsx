import { AnimatePresence, motion } from 'motion/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { useApp } from '../store'
import { db } from '../db/database'
import { formatClock, todayKey } from '../utils/date'
import { MonolithLogo } from './ui/MonolithLogo'

const RADIUS = 132
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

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
    t,
  } = useApp()
  const sessionsToday = useLiveQuery(
    () => db.focusSessions.where('date').equals(todayKey()).count(),
    [],
    0,
  )

  const running = timer.status === 'running'
  const paused = timer.status === 'paused'
  const progress = timer.duration > 0 ? timer.remaining / timer.duration : 0

  return (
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
            <button type="button" className="icon-btn" onClick={() => setAmbientOpen(false)} aria-label={t('ambient.closeAria')}>
              <X size={20} strokeWidth={1.6} />
            </button>
          </div>

          <div className="ambient-body">
            <span className="ambient-eyebrow">
              {running || paused ? t('ambient.eyebrowActive') : t('ambient.eyebrowIdle')}
            </span>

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
                    number: Math.max(1, sessionsToday + (running || paused ? 1 : 0)),
                  })}
                </span>
              </div>
            </div>

            <h2 className="ambient-title">{timer.meta.title || t('common.deepWork')}</h2>
            <p className="ambient-sub">
              {t('ambient.sub', { minutes: Math.round(timer.duration / 60) })}
            </p>

            <div className="ambient-controls">
              <button type="button" className="ambient-secondary" onClick={resetTimer} aria-label={t('ambient.resetAria')}>
                <RotateCcw size={17} strokeWidth={1.7} />
              </button>

              {timer.status === 'idle' ? (
                <button
                  type="button"
                  className="ambient-primary"
                  onClick={() => startTimer(25, timer.meta)}
                  aria-label={t('ambient.startAria')}
                >
                  <Play size={22} strokeWidth={1.8} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  className="ambient-primary"
                  onClick={() => (running ? pauseTimer() : resumeTimer())}
                  aria-label={running ? t('ambient.pauseAria') : t('ambient.resumeAria')}
                >
                  {running ? (
                    <Pause size={22} strokeWidth={1.8} fill="currentColor" />
                  ) : (
                    <Play size={22} strokeWidth={1.8} fill="currentColor" />
                  )}
                </button>
              )}

              <button type="button" className="ambient-secondary" onClick={stopTimer} aria-label={t('ambient.endAria')}>
                <X size={17} strokeWidth={1.7} />
              </button>
            </div>

            <p className="ambient-foot">
              {paused ? t('ambient.paused') : t('ambient.idleFoot')}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
