import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Lock } from 'lucide-react'
import { useApp } from '../store'

export type SlowUnlockAction = 'pause' | 'end' | 'reset' | 'close'

interface SlowUnlockProps {
  action: SlowUnlockAction | null
  onCancel: () => void
  onConfirm: () => void
}

const HOLD_MS = 4000

/** Deliberate friction before leaving or pausing a Monolith Mode session. */
export function SlowUnlock({ action, onCancel, onConfirm }: SlowUnlockProps) {
  const { t } = useApp()
  const [progress, setProgress] = useState(0)
  const holdingRef = useRef(false)
  const startRef = useRef(0)
  const frameRef = useRef<number | null>(null)
  const doneRef = useRef(false)

  const stopLoop = useCallback(() => {
    if (frameRef.current !== null) {
      window.clearInterval(frameRef.current)
      frameRef.current = null
    }
  }, [])

  const reset = useCallback(() => {
    holdingRef.current = false
    doneRef.current = false
    stopLoop()
    setProgress(0)
  }, [stopLoop])

  useEffect(() => {
    reset()
    return reset
  }, [action, reset])

  useEffect(() => {
    if (!action) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [action, onCancel])

  if (!action || typeof document === 'undefined') return null

  const actionLabel = t(
    action === 'pause'
      ? 'unlock.pause'
      : action === 'end'
        ? 'unlock.end'
        : action === 'reset'
          ? 'unlock.reset'
          : 'unlock.close',
  )

  const begin = () => {
    if (holdingRef.current) return
    holdingRef.current = true
    doneRef.current = false
    startRef.current = performance.now()
    setProgress(0)
    stopLoop()
    frameRef.current = window.setInterval(() => {
      if (!holdingRef.current) return
      const ratio = Math.min(1, (performance.now() - startRef.current) / HOLD_MS)
      setProgress(ratio)
      if (ratio >= 1 && !doneRef.current) {
        doneRef.current = true
        holdingRef.current = false
        stopLoop()
        onConfirm()
      }
    }, 40)
  }

  const release = () => {
    if (doneRef.current) return
    holdingRef.current = false
    stopLoop()
    setProgress(0)
  }

  const percent = Math.round(progress * 100)

  return createPortal(
    <div className="slow-unlock-root">
      <div className="overlay-modal-backdrop" onClick={onCancel} />
      <section
        className="slow-unlock-card"
        role="dialog"
        aria-modal="true"
        aria-label={t('unlock.title')}
      >
        <div className="slow-unlock-icon" aria-hidden="true">
          <Lock size={20} strokeWidth={1.7} />
        </div>
        <span className="overlay-modal-eyebrow">{t('unlock.eyebrow')}</span>
        <h2 className="slow-unlock-title">{t('unlock.title')}</h2>
        <p className="slow-unlock-body">{t('unlock.body', { action: actionLabel })}</p>

        <button
          type="button"
          className={`slow-unlock-hold${holdingRef.current ? ' is-holding' : ''}`}
          style={{ ['--hold-progress' as string]: `${percent}%` }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture?.(event.pointerId)
            begin()
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={release}
          onContextMenu={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
              event.preventDefault()
              begin()
            }
          }}
          onKeyUp={(event) => {
            if (event.key === ' ' || event.key === 'Enter') release()
          }}
        >
          <span className="slow-unlock-hold-fill" aria-hidden="true" />
          <span className="slow-unlock-hold-label">
            {progress > 0 ? t('unlock.holding') : t('unlock.hold', { action: actionLabel })}
          </span>
        </button>

        <p className="slow-unlock-note">{t('unlock.emergencyNote')}</p>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          {t('unlock.cancel')}
        </button>
      </section>
    </div>,
    document.body,
  )
}
