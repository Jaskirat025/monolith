import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, LoaderCircle, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { OverlayModal } from './ui/OverlayModal'
import { useApp, type ShareMode } from '../store'
import { db } from '../db/database'
import { computeWrappedStats } from '../utils/stats'
import { exportShareImage, renderShareImage } from '../utils/shareCard'
import { readRestDays } from '../utils/storage'

const MODES: ShareMode[] = ['week', 'year', 'pledge', 'receipt']
const PLEDGE_MINUTES = [25, 40, 60, 90]

const tabLabelKey = (mode: ShareMode) =>
  mode === 'week'
    ? 'share.tabWeek'
    : mode === 'year'
      ? 'share.tabYear'
      : mode === 'pledge'
        ? 'share.tabPledge'
        : 'share.tabReceipt'

const hintKey = (mode: ShareMode) =>
  mode === 'week'
    ? 'share.weekHint'
    : mode === 'year'
      ? 'share.yearHint'
      : mode === 'pledge'
        ? 'share.pledgeHint'
        : 'share.receiptHint'

/** Full-screen share studio: Week, Wrapped, Focus Pledge and Offline Receipt cards. */
export function ShareCardSheet() {
  const {
    shareMode,
    setShareMode,
    locale,
    t,
    tp,
    profileName,
    monolithMinutes,
  } = useApp()
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [])
  const habits = useLiveQuery(() => db.habits.toArray(), [], [])
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], [])
  const notes = useLiveQuery(() => db.notes.toArray(), [], [])
  const moods = useLiveQuery(() => db.moodLogs.toArray(), [], [])
  const sessions = useLiveQuery(() => db.focusSessions.toArray(), [], [])

  const [pledgeMinutes, setPledgeMinutes] = useState(monolithMinutes)
  const [pledgeTitle, setPledgeTitle] = useState('')
  const [storageBytes, setStorageBytes] = useState(0)
  const [preview, setPreview] = useState<{ dataUrl: string; filename: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const exportLock = useRef(false)

  const open = shareMode !== null
  const mode: ShareMode = shareMode ?? 'week'

  const { weekStats, yearStats } = useMemo(() => {
    const base = { tasks, habits, logs: habitLogs, moods, sessions, restDays: readRestDays() }
    return { weekStats: computeWrappedStats(base, 'week'), yearStats: computeWrappedStats(base, 'year') }
  }, [tasks, habits, habitLogs, moods, sessions])

  useEffect(() => {
    if (shareMode === 'pledge') setPledgeMinutes(monolithMinutes)
  }, [shareMode, monolithMinutes])

  useEffect(() => {
    if (shareMode !== 'receipt') return
    let cancelled = false
    const storage = navigator.storage
    if (storage?.estimate) {
      void storage
        .estimate()
        .then((estimate) => {
          if (!cancelled) setStorageBytes(estimate.usage ?? 0)
        })
        .catch(() => {
          /* storage estimate is optional */
        })
    }
    return () => {
      cancelled = true
    }
  }, [shareMode])

  const stats = mode === 'week' ? weekStats : yearStats
  const input = useMemo(
    () => ({
      mode,
      locale,
      profileName,
      stats,
      totals: {
        tasks: tasks.length,
        habits: habitLogs.length,
        notes: notes.length,
        sessions: sessions.length,
      },
      storageBytes,
      pledgeMinutes,
      pledgeTitle: pledgeTitle.trim() || t('common.deepWork'),
    }),
    [
      mode,
      locale,
      profileName,
      stats,
      tasks.length,
      habitLogs.length,
      notes.length,
      sessions.length,
      storageBytes,
      pledgeMinutes,
      pledgeTitle,
      t,
    ],
  )

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setBusy(true)
    setPreview(null)
    renderShareImage(input)
      .then((result) => {
        if (cancelled) return
        setPreview(result)
      })
      .catch(() => {
        if (!cancelled) {
          setPreview(null)
          toast.error(t('share.failed'))
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, input, t])

  const close = () => setShareMode(null)

  const share = async () => {
    if (!preview || exportLock.current) return
    exportLock.current = true
    setExporting(true)
    try {
      const result = await exportShareImage(
        preview.dataUrl,
        preview.filename,
        `${t('share.footer')} · MONOLITH`,
      )
      if (result === 'shared') toast.success(t('share.shared'))
      else if (result === 'downloaded') toast.success(t('share.downloaded'))
      else if (result === 'failed') toast.error(t('share.failed'))
    } finally {
      exportLock.current = false
      setExporting(false)
    }
  }

  const activeStats = mode === 'year' ? yearStats : weekStats

  return (
    <OverlayModal
      open={open}
      onClose={close}
      title={t('share.title')}
      eyebrow={t('share.eyebrowModal')}
      closeLabel={t('common.close')}
      className="share-modal"
    >
      <div className="share-tabs" role="tablist" aria-label={t('share.title')}>
        {MODES.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={mode === item}
            className={`share-tab${mode === item ? ' is-active' : ''}`}
            onClick={() => setShareMode(item)}
          >
            {t(tabLabelKey(item))}
          </button>
        ))}
      </div>

      <p className="share-hint">{t(hintKey(mode))}</p>

      {mode === 'pledge' ? (
        <div className="share-pledge-controls">
          <div className="field">
            <span className="field-label">{t('share.pledgeMinutes')}</span>
            <div className="chip-row">
              {PLEDGE_MINUTES.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className={`chip${pledgeMinutes === minutes ? ' is-active' : ''}`}
                  onClick={() => setPledgeMinutes(minutes)}
                >
                  {minutes} {t('units.min')}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span className="field-label">{t('share.pledgeTitle')}</span>
            <input
              className="text-input"
              value={pledgeTitle}
              maxLength={80}
              placeholder={t('share.pledgePlaceholder')}
              onChange={(event) => setPledgeTitle(event.target.value)}
            />
          </label>
        </div>
      ) : null}

      <div className="share-stage">
        {busy || !preview ? (
          <div className="share-loading" aria-live="polite">
            <LoaderCircle size={20} className="spin" />
            <span>{t('share.rendering')}</span>
          </div>
        ) : (
          <img className="share-preview" src={preview.dataUrl} alt={t(tabLabelKey(mode))} />
        )}
      </div>

      {mode === 'week' || mode === 'year' ? (
        <div className="share-summary" aria-hidden="true">
          <span>{tp('count.sessions', activeStats.focusSessions)}</span>
          <i />
          <span>{t('share.consistency')} {Math.round(activeStats.consistency * 100)}%</span>
          <i />
          <span>{t('share.bestStreak')} {activeStats.bestStreak}d</span>
        </div>
      ) : null}

      <div className="share-actions">
        <button
          type="button"
          className="btn btn--primary btn--wide"
          onClick={() => void share()}
          disabled={!preview || exporting}
        >
          {exporting ? (
            <LoaderCircle size={16} className="spin" />
          ) : (
            <Share2 size={16} strokeWidth={1.8} />
          )}
          {exporting ? t('share.exporting') : t('share.export')}
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => {
            if (!preview) return
            const anchor = document.createElement('a')
            anchor.href = preview.dataUrl
            anchor.download = preview.filename
            document.body.appendChild(anchor)
            anchor.click()
            anchor.remove()
            toast.success(t('share.downloaded'))
          }}
          disabled={!preview || exporting}
          aria-label={t('share.save')}
        >
          <Download size={16} strokeWidth={1.8} />
        </button>
      </div>
    </OverlayModal>
  )
}
