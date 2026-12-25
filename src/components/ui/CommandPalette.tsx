import { useEffect, useState } from 'react'
import { Command } from 'cmdk'
import { AnimatePresence, motion } from 'motion/react'
import {
  Download,
  Flame,
  ListChecks,
  Lock,
  NotebookPen,
  Plus,
  QrCode,
  ReceiptText,
  Settings,
  Share2,
  Star,
  Timer,
} from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '../../store'
import { db } from '../../db/database'
import { createTask } from '../../features/tasks/taskActions'
import { createSnapshot, downloadSnapshot } from '../../db/backup'
import { defaultPriority, parseOmni } from '../../utils/omniParser'
import { iconForHabit } from '../../utils/habitIcon'
import { todayKey } from '../../utils/date'

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    setTab,
    startTimer,
    setAmbientOpen,
    setSettingsOpen,
    theme,
    setTheme,
    locale,
    t,
    startMonolithMode,
    setShareMode,
    setCardOpen,
  } = useApp()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!paletteOpen) {
      setQuery('')
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [paletteOpen])

  const close = () => setPaletteOpen(false)

  const capture = async () => {
    const text = query.trim()
    if (!text) return
    const parsed = parseOmni(text, new Date(), locale)
    if (parsed.kind === 'focus') {
      startTimer(parsed.focusMinutes, {
        title: parsed.title || t('common.deepWork'),
        taskId: null,
        habitId: null,
      })
      close()
      setAmbientOpen(true)
      return
    }
    if (!parsed.title) {
      toast.error(t('today.addTitleFirst'))
      return
    }
    if (parsed.kind === 'note') {
      const id = await db.notes.add({
        title: parsed.title,
        body: '',
        tags: parsed.tags,
        pinned: false,
        date: todayKey(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      })
      close()
      setTab('notes')
      toast(t('today.noteCaptured'), {
        description: parsed.title,
        action: { label: t('common.undo'), onClick: () => void db.notes.delete(id) },
      })
      return
    }
    if (parsed.kind === 'habit') {
      const draft = parsed.habit
      const count = await db.habits.count()
      const id = await db.habits.add({
        name: parsed.title,
        icon: iconForHabit(parsed.title),
        type: draft?.type ?? 'boolean',
        target: draft?.target ?? 1,
        unit: draft?.unit ?? '',
        step: draft?.step ?? 1,
        order: count,
        createdAt: Date.now(),
        archived: false,
      })
      close()
      setTab('habits')
      toast.success(t('common.habitCreated'), {
        description: parsed.title,
        action: { label: t('common.undo'), onClick: () => void db.habits.delete(id) },
      })
      return
    }
    const id = await createTask({
      title: parsed.title,
      priority: defaultPriority(parsed),
      tags: parsed.tags,
      due: parsed.date ?? todayKey(),
      time: parsed.time,
      recurrence: parsed.recurrence,
    })
    close()
    toast.success(t('common.taskAdded'), {
      description: parsed.tags.length
        ? parsed.tags.map((tag) => `#${tag}`).join(' ')
        : t('palette.scheduledToday'),
      action: { label: t('common.undo'), onClick: () => void db.tasks.delete(id) },
    })
  }

  const startFocus = () => {
    startTimer(25, { title: t('common.deepWork'), taskId: null, habitId: null })
    close()
    setAmbientOpen(true)
  }

  const navigate = (tab: 'today' | 'tasks' | 'habits' | 'notes') => {
    setTab(tab)
    close()
  }

  const exportData = async () => {
    const snapshot = await createSnapshot()
    downloadSnapshot(snapshot)
    close()
    toast.success(t('common.snapshotExported'))
  }

  return (
    <AnimatePresence>
      {paletteOpen && (
        <motion.div
          className="cmdk-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={close}
        >
          <motion.div
            className="cmdk"
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(event) => event.stopPropagation()}
          >
            <Command label={t('palette.label')} loop>
              <Command.Input
                className="cmdk-input"
                value={query}
                onValueChange={setQuery}
                placeholder={t('palette.placeholder')}
                autoFocus
              />
              <Command.List className="cmdk-list">
                <Command.Empty className="cmdk-empty">{t('palette.empty')}</Command.Empty>

                {query.trim() && (
                  <Command.Group heading={t('palette.groupCapture')} className="cmdk-group">
                    <Command.Item className="cmdk-item" value={`capture ${query}`} onSelect={() => void capture()}>
                      <Plus size={15} strokeWidth={1.7} />
                      <span>{query.trim()}</span>
                      <kbd className="cmdk-kbd">↵</kbd>
                    </Command.Item>
                  </Command.Group>
                )}

                <Command.Group heading={t('palette.groupGoTo')} className="cmdk-group">
                  <Command.Item className="cmdk-item" value={`today ${t('common.today')}`} onSelect={() => navigate('today')}>
                    <Star size={15} strokeWidth={1.6} /> {t('common.today')}
                  </Command.Item>
                  <Command.Item className="cmdk-item" value={`tasks ${t('nav.tasks')}`} onSelect={() => navigate('tasks')}>
                    <ListChecks size={15} strokeWidth={1.6} /> {t('nav.tasks')}
                  </Command.Item>
                  <Command.Item className="cmdk-item" value={`habits ${t('nav.habits')}`} onSelect={() => navigate('habits')}>
                    <Flame size={15} strokeWidth={1.6} /> {t('nav.habits')}
                  </Command.Item>
                  <Command.Item className="cmdk-item" value={`notes ${t('nav.notes')}`} onSelect={() => navigate('notes')}>
                    <NotebookPen size={15} strokeWidth={1.6} /> {t('nav.notes')}
                  </Command.Item>
                </Command.Group>

                <Command.Group heading={t('palette.groupActions')} className="cmdk-group">
                  <Command.Item
                    className="cmdk-item"
                    value={`start focus timer ${t('palette.startFocus')}`}
                    onSelect={startFocus}
                  >
                    <Timer size={15} strokeWidth={1.6} /> {t('palette.startFocus')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`monolith mode ${t('palette.startMonolith')}`}
                    onSelect={() => {
                      close()
                      startMonolithMode()
                    }}
                  >
                    <Lock size={15} strokeWidth={1.6} /> {t('palette.startMonolith')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`share week ${t('palette.shareWeek')}`}
                    onSelect={() => {
                      close()
                      setShareMode('week')
                    }}
                  >
                    <Share2 size={15} strokeWidth={1.6} /> {t('palette.shareWeek')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`share wrapped ${t('palette.shareWrapped')}`}
                    onSelect={() => {
                      close()
                      setShareMode('year')
                    }}
                  >
                    <Share2 size={15} strokeWidth={1.6} /> {t('palette.shareWrapped')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`offline receipt ${t('palette.shareReceipt')}`}
                    onSelect={() => {
                      close()
                      setShareMode('receipt')
                    }}
                  >
                    <ReceiptText size={15} strokeWidth={1.6} /> {t('palette.shareReceipt')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`qr nfc card ${t('palette.focusCard')}`}
                    onSelect={() => {
                      close()
                      setCardOpen(true)
                    }}
                  >
                    <QrCode size={15} strokeWidth={1.6} /> {t('palette.focusCard')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`toggle theme ${t('palette.toggleTheme')}`}
                    onSelect={() => {
                      setTheme(theme === 'emerald' ? 'oled' : 'emerald')
                      toast.success(
                        theme === 'emerald' ? t('theme.oledEnabled') : t('theme.emeraldEnabled'),
                      )
                      close()
                    }}
                  >
                    <Flame size={15} strokeWidth={1.6} /> {t('palette.toggleTheme')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`export backup ${t('palette.exportBackup')}`}
                    onSelect={() => void exportData()}
                  >
                    <Download size={15} strokeWidth={1.6} /> {t('palette.exportBackup')}
                  </Command.Item>
                  <Command.Item
                    className="cmdk-item"
                    value={`settings ${t('settings.title')}`}
                    onSelect={() => {
                      close()
                      setSettingsOpen(true)
                    }}
                  >
                    <Settings size={15} strokeWidth={1.6} /> {t('settings.title')}
                  </Command.Item>
                </Command.Group>
              </Command.List>
              <div className="cmdk-footer">
                <span>
                  <kbd>↑</kbd> <kbd>↓</kbd> {t('palette.navigate')}
                </span>
                <span>
                  <kbd>↵</kbd> {t('palette.select')}
                </span>
                <span>
                  <kbd>esc</kbd> {t('common.close')}
                </span>
              </div>
            </Command>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
