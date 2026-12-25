import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  BellOff,
  Check,
  Fingerprint,
  Lock,
  RefreshCw,
  Search,
  Volume2,
} from 'lucide-react'
import { toast } from 'sonner'
import { OverlayModal } from '../../components/ui/OverlayModal'
import { useApp } from '../../store'
import {
  getInstalledApps,
  isNativeAndroid,
  openAccessibilitySettings,
  openAppNotificationSettings,
  openNotificationPolicySettings,
  requestNativeNotificationPermission,
  type InstalledApp,
} from '../../utils/native'
import type { AmbientSoundId } from '../../utils/storage'

const DURATIONS = [25, 40, 60, 90]
const SOUNDS: AmbientSoundId[] = ['off', 'brown', 'rain', 'fire', 'drone']

interface DeepFocusSettingsProps {
  active: boolean
}

export function DeepFocusSettings({ active }: DeepFocusSettingsProps) {
  const {
    t,
    monolithMinutes,
    setMonolithMinutes,
    ambientSound,
    setAmbientSound,
    blockDuringFocus,
    setBlockDuringFocus,
    silenceMonolith,
    setSilenceMonolith,
    emergencyUnlocks,
    setEmergencyUnlocks,
    blockedApps,
    setBlockedApps,
    permissions,
    refreshPermissions,
  } = useApp()
  const native = isNativeAndroid()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>(blockedApps)
  const [apps, setApps] = useState<InstalledApp[]>([])
  const [appsLoading, setAppsLoading] = useState(false)
  const [appsError, setAppsError] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (active) void refreshPermissions()
  }, [active, refreshPermissions])

  useEffect(() => {
    if (!pickerOpen || !native) return
    let cancelled = false
    setAppsLoading(true)
    setAppsError(false)
    getInstalledApps()
      .then((list) => {
        if (!cancelled) setApps(list)
      })
      .catch(() => {
        if (!cancelled) setAppsError(true)
      })
      .finally(() => {
        if (!cancelled) setAppsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [pickerOpen, native])

  const visibleApps = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return apps
      .filter((app) => !needle || app.label.toLowerCase().includes(needle) || app.packageName.toLowerCase().includes(needle))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [apps, query])

  const openPicker = () => {
    setDraft(blockedApps)
    setQuery('')
    setPickerOpen(true)
  }

  const toggleDraft = (packageName: string) => {
    setDraft((current) =>
      current.includes(packageName)
        ? current.filter((item) => item !== packageName)
        : [...current, packageName],
    )
  }

  const savePicker = () => {
    setBlockedApps(draft)
    setPickerOpen(false)
    toast.success(t('settings.appsSaved'))
  }

  const permissionRows = [
    {
      key: 'accessibility',
      label: t('settings.permAccessibility'),
      detail: t('settings.permAccessibilityDesc'),
      granted: permissions.accessibility,
      icon: <Fingerprint size={15} strokeWidth={1.7} />,
      action: () => void openAccessibilitySettings(),
      actionLabel: t('settings.permOpen'),
    },
    {
      key: 'dnd',
      label: t('settings.permDnd'),
      detail: t('settings.permDndDesc'),
      granted: permissions.notificationPolicy,
      icon: <BellOff size={15} strokeWidth={1.7} />,
      action: () => void openNotificationPolicySettings(),
      actionLabel: t('settings.permOpen'),
    },
    {
      key: 'notifications',
      label: t('settings.permNotifications'),
      detail: t('settings.permNotificationsDesc'),
      granted: permissions.notifications,
      icon: <Bell size={15} strokeWidth={1.7} />,
      action: () => {
        void requestNativeNotificationPermission()
        void openAppNotificationSettings()
      },
      actionLabel: t('settings.permAllow'),
    },
  ]

  return (
    <>
      <section className="settings-section">
        <h3 className="settings-heading">
          <Lock size={14} strokeWidth={1.7} /> {t('settings.deepFocus')}
        </h3>
        <p className="settings-copy">{t('settings.deepFocusCopy')}</p>

        {native ? (
          <div className="permission-list">
            {permissionRows.map((row) => (
              <div key={row.key} className="permission-row">
                <span className={`permission-icon${row.granted ? ' is-granted' : ''}`}>{row.icon}</span>
                <div className="permission-copy">
                  <span className="permission-label">
                    {row.label}
                    <span className={`status-tag${row.granted ? ' is-on' : ''}`}>
                      {row.granted ? t('settings.permGranted') : t('settings.permMissing')}
                    </span>
                  </span>
                  <span className="settings-meta">{row.detail}</span>
                </div>
                {!row.granted ? (
                  <button type="button" className="btn btn--outline btn--sm" onClick={row.action}>
                    {row.actionLabel}
                  </button>
                ) : (
                  <Check size={16} strokeWidth={2} className="permission-check" />
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn btn--ghost btn--sm permission-refresh"
              onClick={() => void refreshPermissions()}
            >
              <RefreshCw size={13} strokeWidth={1.7} /> {t('settings.permRefresh')}
            </button>
          </div>
        ) : (
          <p className="settings-callout">{t('settings.androidOnly')}</p>
        )}

        <div className="field">
          <span className="field-label">{t('settings.monolithDuration')}</span>
          <span className="settings-meta">{t('settings.monolithDurationCopy')}</span>
          <div className="chip-row">
            {DURATIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                className={`chip${monolithMinutes === minutes ? ' is-active' : ''}`}
                onClick={() => setMonolithMinutes(minutes)}
                aria-pressed={monolithMinutes === minutes}
              >
                {minutes} {t('units.min')}
              </button>
            ))}
          </div>
        </div>

        {native ? (
          <>
            <div className="toggle-row">
              <div>
                <span className="field-label">{t('settings.blockDuringFocus')}</span>
                <span className="settings-meta">{t('settings.blockDuringFocusCopy')}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={blockDuringFocus}
                aria-label={t('settings.blockDuringFocus')}
                className={`switch${blockDuringFocus ? ' is-on' : ''}`}
                onClick={() => setBlockDuringFocus(!blockDuringFocus)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <span className="field-label">{t('settings.silenceMonolith')}</span>
                <span className="settings-meta">{t('settings.silenceMonolithCopy')}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={silenceMonolith}
                aria-label={t('settings.silenceMonolith')}
                className={`switch${silenceMonolith ? ' is-on' : ''}`}
                onClick={() => setSilenceMonolith(!silenceMonolith)}
              >
                <span />
              </button>
            </div>

            <div className="field">
              <span className="field-label">{t('settings.emergencyUnlocks')}</span>
              <span className="settings-meta">{t('settings.emergencyUnlocksCopy')}</span>
              <div className="chip-row">
                {[1, 2].map((count) => (
                  <button
                    key={count}
                    type="button"
                    className={`chip${emergencyUnlocks === count ? ' is-active' : ''}`}
                    onClick={() => setEmergencyUnlocks(count)}
                    aria-pressed={emergencyUnlocks === count}
                  >
                    {t(count === 1 ? 'settings.emergencyOne' : 'settings.emergencyTwo')}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t('settings.blockedApps')}</span>
              <span className="settings-meta">{t('settings.blockedAppsCopy')}</span>
              <div className="settings-actions">
                <button type="button" className="btn btn--outline" onClick={openPicker}>
                  <Lock size={15} strokeWidth={1.7} /> {t('settings.chooseApps')}
                </button>
                <span className="settings-count">
                  {t('settings.appsChosen', { count: blockedApps.length })}
                </span>
              </div>
            </div>
          </>
        ) : null}
      </section>

      <section className="settings-section">
        <h3 className="settings-heading">
          <Volume2 size={14} strokeWidth={1.7} /> {t('settings.sound')}
        </h3>
        <p className="settings-copy">{t('settings.soundCopy')}</p>
        <div className="chip-row">
          {SOUNDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className={`chip${ambientSound === kind ? ' is-active' : ''}`}
              onClick={() => setAmbientSound(kind)}
              aria-pressed={ambientSound === kind}
            >
              {t(`sound.${kind}`)}
            </button>
          ))}
        </div>
      </section>

      <OverlayModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t('settings.appPickerTitle')}
        eyebrow={t('settings.blockedApps')}
        closeLabel={t('common.close')}
        className="app-picker-modal"
      >
        {!native ? (
          <p className="settings-callout">{t('settings.appPickerAndroid')}</p>
        ) : (
          <>
            <label className="search-field">
              <Search size={15} strokeWidth={1.7} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('settings.appPickerSearch')}
                aria-label={t('settings.appPickerSearch')}
              />
            </label>
            {appsLoading ? (
              <p className="settings-meta app-picker-state">{t('settings.appPickerLoading')}</p>
            ) : appsError ? (
              <p className="settings-callout">{t('settings.appPickerError')}</p>
            ) : visibleApps.length === 0 ? (
              <p className="settings-meta app-picker-state">{t('settings.appPickerEmpty')}</p>
            ) : (
              <div className="app-list">
                {visibleApps.map((app) => {
                  const selected = draft.includes(app.packageName)
                  return (
                    <button
                      key={app.packageName}
                      type="button"
                      className={`app-row${selected ? ' is-selected' : ''}`}
                      onClick={() => toggleDraft(app.packageName)}
                      aria-pressed={selected}
                    >
                      <span className="app-row-mark">{selected ? <Check size={13} strokeWidth={2.4} /> : null}</span>
                      <span className="app-row-copy">
                        <span className="app-row-label">{app.label}</span>
                        <span className="app-row-package">{app.packageName}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
            <div className="share-actions">
              <button type="button" className="btn btn--primary btn--wide" onClick={savePicker}>
                {t('settings.appPickerSave')} · {draft.length}
              </button>
            </div>
          </>
        )}
      </OverlayModal>
    </>
  )
}
