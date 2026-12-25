import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Cloud, CloudDownload, CloudUpload, Database, Download, RefreshCw, Trash2, Upload, User } from 'lucide-react'
import { toast } from 'sonner'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { LanguagePicker } from '../../components/ui/LanguagePicker'
import { MonolithLogo } from '../../components/ui/MonolithLogo'
import {
  createSnapshot,
  downloadSnapshot,
  parseBackup,
  restoreSnapshot,
} from '../../db/backup'
import { clearAllData, loadSampleData } from '../../db/seed'
import { checkToken, lastSyncLabel, pullFromGist, pushToGist, readGistCredentials, saveGistCredentials } from '../../db/gistSync'
import { splitInlineCode } from '../../i18n'
import { useApp } from '../../store'
import { THEMES } from '../../utils/themes'
import { DeepFocusSettings } from './DeepFocusSettings'
import { ShareInteropSettings } from './ShareInteropSettings'

interface SettingsViewProps {
  open: boolean
  onClose: () => void
}

export function SettingsView({ open, onClose }: SettingsViewProps) {
  const { theme, setTheme, locale, setLocale, t, tp, profileName, setProfileName } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const stored = readGistCredentials()
  const [nameDraft, setNameDraft] = useState(profileName)
  const [token, setToken] = useState(stored.token)
  const [gistId, setGistId] = useState(stored.gistId)
  const [busy, setBusy] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState(lastSyncLabel())

  useEffect(() => {
    setNameDraft(profileName)
  }, [profileName])

  const saveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileName(nameDraft)
    toast.success(
      nameDraft.trim()
        ? t('settings.hello', { name: nameDraft.trim() })
        : t('settings.nameCleared'),
    )
  }

  const exportBackup = async () => {
    setBusy('export')
    try {
      const snapshot = await createSnapshot()
      const name = downloadSnapshot(snapshot)
      toast.success(t('common.snapshotExported'), { description: name })
    } catch {
      toast.error(t('settings.exportFailed'))
    } finally {
      setBusy(null)
    }
  }

  const importBackup = async (file: File) => {
    setBusy('import')
    try {
      const text = await file.text()
      const payload = parseBackup(text, locale)
      await restoreSnapshot(payload)
      setTheme(payload.preferences.theme)
      setProfileName(payload.preferences.profileName)
      setLocale(payload.preferences.locale)
      toast.success(t('settings.restored'), {
        description: `${tp('count.tasks', payload.data.tasks.length)} · ${tp(
          'count.habits',
          payload.data.habits.length,
        )} · ${tp('count.notes', payload.data.notes.length)}`,
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.importFailed'))
    } finally {
      setBusy(null)
    }
  }

  const push = async () => {
    setBusy('push')
    try {
      saveGistCredentials({ token, gistId })
      const result = await pushToGist({ token, gistId }, locale)
      setGistId(result.gistId)
      setLastSync(result.syncedAt)
      toast.success(t('settings.pushSuccess'), { description: t('settings.pushSuccessDesc') })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.pushFailed'))
    } finally {
      setBusy(null)
    }
  }

  const pull = async () => {
    setBusy('pull')
    try {
      saveGistCredentials({ token, gistId })
      const payload = await pullFromGist({ token, gistId }, locale)
      await restoreSnapshot(payload)
      setTheme(payload.preferences.theme)
      setProfileName(payload.preferences.profileName)
      setLocale(payload.preferences.locale)
      setLastSync(new Date().toISOString())
      toast.success(t('settings.pullSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.pullFailed'))
    } finally {
      setBusy(null)
    }
  }

  const verify = async () => {
    if (!token.trim()) {
      toast.error(t('settings.tokenFirst'))
      return
    }
    setBusy('verify')
    try {
      const login = await checkToken(token.trim(), locale)
      toast.success(t('settings.connectedAs', { login }), {
        description: t('settings.connectedDesc'),
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.tokenFailed'))
    } finally {
      setBusy(null)
    }
  }

  const clear = async () => {
    if (!window.confirm(t('settings.clearConfirm'))) return
    await clearAllData()
    toast(t('settings.cleared'), {
      description: t('settings.clearedDesc'),
      action: { label: t('settings.loadSampleAction'), onClick: () => void loadSampleData(locale) },
    })
  }

  const loadSample = async () => {
    if (!window.confirm(t('settings.loadSampleConfirm'))) return
    await loadSampleData(locale)
    toast.success(t('settings.sampleLoaded'))
  }

  return (
    <BottomSheet open={open} onOpenChange={(next) => !next && onClose()} title={t('settings.title')}>
      <div className="settings">
        <div className="settings-brand">
          <MonolithLogo size={34} withWordmark />
          <span className="settings-version">{t('settings.version')}</span>
        </div>

        <section className="settings-section">
          <h3 className="settings-heading">
            <User size={14} strokeWidth={1.7} /> {t('settings.profile')}
          </h3>
          <p className="settings-copy">{t('settings.profileCopy')}</p>
          <form className="inline-add settings-profile" onSubmit={saveName}>
            <input
              className="text-input"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              placeholder={t('common.yourName')}
              maxLength={24}
              aria-label={t('common.yourName')}
              autoComplete="given-name"
            />
            <button type="submit" className="btn btn--outline">
              {t('common.save')}
            </button>
          </form>
        </section>

        <section className="settings-section">
          <h3 className="settings-heading">{t('settings.appearance')}</h3>
          <div className="theme-grid">
            {THEMES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`theme-card${theme === option.id ? ' is-active' : ''}`}
                onClick={() => setTheme(option.id)}
                aria-pressed={theme === option.id}
              >
                <span className="theme-swatch" style={{ background: option.swatch }}>
                  <i style={{ background: '#D8B46A' }} />
                </span>
                <span className="theme-name">{t(option.nameKey)}</span>
                <span className="theme-detail">{t(option.detailKey)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <h3 className="settings-heading">{t('settings.language')}</h3>
          <p className="settings-copy">{t('settings.languageCopy')}</p>
          <LanguagePicker />
        </section>

        <DeepFocusSettings active={open} />

        <section className="settings-section">
          <h3 className="settings-heading">
            <Database size={14} strokeWidth={1.7} /> {t('settings.localData')}
          </h3>
          <p className="settings-copy">{t('settings.localDataCopy')}</p>
          <div className="settings-actions">
            <button type="button" className="btn btn--outline" onClick={() => void exportBackup()} disabled={busy === 'export'}>
              <Download size={15} strokeWidth={1.7} /> {t('settings.exportJson')}
            </button>
            <button type="button" className="btn btn--outline" onClick={() => fileRef.current?.click()} disabled={busy === 'import'}>
              <Upload size={15} strokeWidth={1.7} /> {t('settings.importJson')}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importBackup(file)
              event.target.value = ''
            }}
          />
          <div className="settings-actions">
            <button type="button" className="btn btn--ghost" onClick={() => void loadSample()}>
              <RefreshCw size={15} strokeWidth={1.7} /> {t('settings.loadSample')}
            </button>
            <button type="button" className="btn btn--danger" onClick={() => void clear()}>
              <Trash2 size={15} strokeWidth={1.7} /> {t('settings.clearAll')}
            </button>
          </div>
        </section>

        <ShareInteropSettings />

        <section className="settings-section">
          <h3 className="settings-heading">
            <Cloud size={14} strokeWidth={1.7} /> {t('settings.gist')}
          </h3>
          <p className="settings-copy">{t('settings.gistCopy')}</p>
          <label className="field">
            <span className="field-label">{t('settings.tokenLabel')}</span>
            <input
              className="text-input text-input--mono"
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="ghp_…"
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span className="field-label">{t('settings.gistIdLabel')}</span>
            <input
              className="text-input text-input--mono"
              value={gistId}
              onChange={(event) => setGistId(event.target.value)}
              placeholder="a1b2c3d4…"
              autoComplete="off"
            />
          </label>
          <div className="settings-actions">
            <button type="button" className="btn btn--outline" onClick={() => void verify()} disabled={busy === 'verify'}>
              <CloudUpload size={15} strokeWidth={1.7} /> {t('settings.checkToken')}
            </button>
            <button type="button" className="btn btn--outline" onClick={() => void push()} disabled={busy === 'push'}>
              <CloudUpload size={15} strokeWidth={1.7} /> {t('settings.push')}
            </button>
            <button type="button" className="btn btn--outline" onClick={() => void pull()} disabled={busy === 'pull'}>
              <CloudDownload size={15} strokeWidth={1.7} /> {t('settings.pull')}
            </button>
          </div>
          <p className="settings-meta">
            {lastSync
              ? t('settings.lastPush', { date: new Date(lastSync).toLocaleString(locale) })
              : t('settings.noSync')}
          </p>
        </section>

        <section className="settings-section">
          <h3 className="settings-heading">{t('settings.about')}</h3>
          <p className="settings-copy">{t('settings.aboutCopy')}</p>
          <p className="settings-meta">
            {splitInlineCode(t('settings.keyboard')).map((part, index) =>
              index % 2 === 1 ? (
                <span key={index} className="mono">{part}</span>
              ) : (
                <span key={index}>{part}</span>
              ),
            )}
          </p>
        </section>
      </div>
    </BottomSheet>
  )
}
