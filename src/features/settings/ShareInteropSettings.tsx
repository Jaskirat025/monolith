import { useRef, useState } from 'react'
import {
  CalendarDays,
  Download,
  ExternalLink,
  FileArchive,
  QrCode,
  ReceiptText,
  Share2,
  Sparkles,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { db } from '../../db/database'
import { useApp } from '../../store'
import { exportBlob } from '../../utils/download'
import { demoCleanUrl, isDemoMode } from '../../utils/demo'
import { buildIcs, buildMarkdownZip, importFiles, type ExportInput } from '../../utils/interop'

async function collectExport(): Promise<ExportInput> {
  const [tasks, habits, habitLogs, notes, moods, sessions] = await Promise.all([
    db.tasks.toArray(),
    db.habits.toArray(),
    db.habitLogs.toArray(),
    db.notes.toArray(),
    db.moodLogs.toArray(),
    db.focusSessions.toArray(),
  ])
  return { tasks, habits, habitLogs, notes, moods, sessions }
}

export function ShareInteropSettings() {
  const { t, locale, setShareMode, setCardOpen } = useApp()
  const importRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const demo = isDemoMode()

  const exportZip = async () => {
    if (busy) return
    setBusy('zip')
    try {
      const data = await collectExport()
      const { blob, filename } = buildMarkdownZip(data)
      await exportBlob(blob, filename, 'MONOLITH export')
      toast.success(t('interop.exported'), { description: filename })
    } catch {
      toast.error(t('settings.exportFailed'))
    } finally {
      setBusy(null)
    }
  }

  const exportIcs = async () => {
    if (busy) return
    setBusy('ics')
    try {
      const tasks = await db.tasks.toArray()
      const { blob, filename } = buildIcs(tasks)
      await exportBlob(blob, filename, 'MONOLITH calendar')
      toast.success(t('interop.exported'), { description: filename })
    } catch {
      toast.error(t('settings.exportFailed'))
    } finally {
      setBusy(null)
    }
  }

  const importFilesNow = async (files: File[]) => {
    if (busy || files.length === 0) return
    setBusy('import')
    try {
      const summary = await importFiles(files, locale)
      toast.success(t('interop.imported'), {
        description: t('interop.importedDesc', {
          notes: summary.notes,
          tasks: summary.tasks,
          skipped: summary.skipped,
        }),
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settings.importFailed'))
    } finally {
      setBusy(null)
    }
  }

  const openDemo = () => {
    const url = new URL(window.location.href)
    url.search = `?demo=1&lang=${locale}`
    url.hash = ''
    window.location.assign(url.toString())
  }

  const openClean = () => {
    window.location.assign(demoCleanUrl() || '/')
  }

  return (
    <>
      <section className="settings-section">
        <h3 className="settings-heading">
          <Share2 size={14} strokeWidth={1.7} /> {t('settings.share')}
        </h3>
        <p className="settings-copy">{t('settings.shareCopy')}</p>
        <div className="tool-grid">
          <button type="button" className="tool-btn" onClick={() => setShareMode('week')}>
            <Share2 size={15} strokeWidth={1.7} /> {t('share.tabWeek')}
          </button>
          <button type="button" className="tool-btn" onClick={() => setShareMode('year')}>
            <Sparkles size={15} strokeWidth={1.7} /> {t('share.tabYear')}
          </button>
          <button type="button" className="tool-btn" onClick={() => setShareMode('pledge')}>
            <Share2 size={15} strokeWidth={1.7} /> {t('share.tabPledge')}
          </button>
          <button type="button" className="tool-btn" onClick={() => setShareMode('receipt')}>
            <ReceiptText size={15} strokeWidth={1.7} /> {t('share.tabReceipt')}
          </button>
          <button type="button" className="tool-btn tool-btn--wide" onClick={() => setCardOpen(true)}>
            <QrCode size={15} strokeWidth={1.7} /> {t('today.focusCard')}
          </button>
        </div>
      </section>

      <section className="settings-section">
        <h3 className="settings-heading">
          <FileArchive size={14} strokeWidth={1.7} /> {t('settings.interop')}
        </h3>
        <p className="settings-copy">{t('settings.interopCopy')}</p>
        <div className="settings-actions">
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => void exportZip()}
            disabled={busy !== null}
          >
            <Download size={15} strokeWidth={1.7} />
            {busy === 'zip' ? t('settings.exporting') : t('settings.exportZip')}
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => void exportIcs()}
            disabled={busy !== null}
          >
            <CalendarDays size={15} strokeWidth={1.7} />
            {busy === 'ics' ? t('settings.exporting') : t('settings.exportIcs')}
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => importRef.current?.click()}
            disabled={busy !== null}
          >
            <Upload size={15} strokeWidth={1.7} />
            {busy === 'import' ? t('settings.importing') : t('settings.importFiles')}
          </button>
        </div>
        <input
          ref={importRef}
          type="file"
          multiple
          accept=".md,.markdown,.txt,.csv,.zip,text/markdown,text/plain,text/csv,application/zip"
          className="sr-only"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])
            event.target.value = ''
            if (files.length > 0) void importFilesNow(files)
          }}
        />
        <p className="settings-meta">{t('settings.importHint')}</p>
      </section>

      <section className="settings-section">
        <h3 className="settings-heading">
          <ExternalLink size={14} strokeWidth={1.7} /> {t('settings.demo')}
        </h3>
        <p className="settings-copy">{t('settings.demoCopy')}</p>
        <div className="settings-actions">
          {demo ? (
            <button type="button" className="btn btn--outline" onClick={openClean}>
              <ExternalLink size={15} strokeWidth={1.7} /> {t('settings.openClean')}
            </button>
          ) : (
            <button type="button" className="btn btn--outline" onClick={openDemo}>
              <ExternalLink size={15} strokeWidth={1.7} /> {t('settings.openDemo')}
            </button>
          )}
        </div>
      </section>
    </>
  )
}
