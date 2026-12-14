import { useEffect, useState } from 'react'
import { Flame, Plus, Timer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Priority, type Task } from '../../db/database'
import { BottomSheet } from '../../components/ui/BottomSheet'
import type { MessageKey } from '../../i18n'
import { formatMinutes, relativeDay } from '../../utils/date'
import { useApp } from '../../store'
import { createTask, deleteTask } from './taskActions'

interface TaskSheetProps {
  open: boolean
  task: Task | null
  subtasks: Task[]
  onClose: () => void
}

const PRIORITIES: Array<{ value: Priority; labelKey: MessageKey }> = [
  { value: 'high', labelKey: 'priority.high' },
  { value: 'med', labelKey: 'priority.med' },
  { value: 'low', labelKey: 'priority.low' },
]

export function TaskSheet({ open, task, subtasks, onClose }: TaskSheetProps) {
  const { startTimer, setAmbientOpen, t, tp, locale } = useApp()
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [priority, setPriority] = useState<Priority>('med')
  const [due, setDue] = useState('')
  const [time, setTime] = useState('')
  const [tags, setTags] = useState('')
  const [newSubtask, setNewSubtask] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(task?.title ?? '')
    setNotes(task?.notes ?? '')
    setPriority(task?.priority ?? 'med')
    setDue(task?.due ?? '')
    setTime(task?.time ?? '')
    setTags((task?.tags ?? []).join(' '))
    setNewSubtask('')
  }, [open, task])

  const parseTags = (value: string): string[] =>
    value
      .split(/[\s,]+/)
      .map((tag) => tag.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean)

  const save = async () => {
    if (!title.trim()) {
      toast.error(t('taskSheet.titleRequired'))
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        notes,
        priority,
        due: due || null,
        time: time || null,
        tags: parseTags(tags),
      }
      if (task?.id) {
        await db.tasks.update(task.id, payload)
        if (task.parentId === null && (task.due ?? null) !== payload.due) {
          const children = await db.tasks.where('parentId').equals(task.id).toArray()
          await Promise.all(
            children.map((child) => (child.id ? db.tasks.update(child.id, { due: payload.due }) : null)),
          )
        }
        toast.success(t('common.taskUpdated'))
      } else {
        await createTask(payload)
        toast.success(t('common.taskAdded'))
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const addSubtask = async () => {
    if (!newSubtask.trim() || !task?.id) return
    await createTask({
      title: newSubtask.trim(),
      parentId: task.id,
      due: task.due,
      priority: task.priority,
    })
    setNewSubtask('')
  }

  const remove = async () => {
    if (!task?.id) return
    await deleteTask(task.id)
    toast(t('common.taskDeleted'))
    onClose()
  }

  const focus = () => {
    if (!task?.id) return
    startTimer(25, { title: task.title, taskId: task.id, habitId: null })
    onClose()
    setAmbientOpen(true)
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={task ? t('taskSheet.titleEdit') : t('taskSheet.titleNew')}
    >
      <div className="sheet-form">
        <label className="field">
          <span className="field-label">{t('taskSheet.titleLabel')}</span>
          <input
            className="text-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('taskSheet.titlePlaceholder')}
            autoFocus
          />
        </label>

        <label className="field">
          <span className="field-label">{t('taskSheet.notesLabel')}</span>
          <textarea
            className="text-area"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={t('taskSheet.notesPlaceholder')}
            rows={3}
          />
        </label>

        <div className="field">
          <span className="field-label">{t('taskSheet.priority')}</span>
          <div className="segmented" role="group" aria-label={t('taskSheet.priority')}>
            {PRIORITIES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segment${priority === option.value ? ' is-active' : ''}`}
                onClick={() => setPriority(option.value)}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">{t('taskSheet.date')}</span>
            <input
              className="text-input text-input--mono"
              type="date"
              value={due}
              onChange={(event) => setDue(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">{t('taskSheet.time')}</span>
            <input
              className="text-input text-input--mono"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">{t('taskSheet.tags')}</span>
          <input
            className="text-input"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder={t('taskSheet.tagsPlaceholder')}
          />
        </label>

        {task?.id && (
          <div className="field">
            <span className="field-label">{t('taskSheet.subtasks')}</span>
            <ul className="sheet-subtasks">
              {subtasks.map((child) => (
                <li key={child.id}>
                  <button
                    type="button"
                    className={`check check--sm${child.done ? ' is-checked' : ''}`}
                    onClick={async () => {
                      if (!child.id) return
                      await db.tasks.update(child.id, {
                        done: !child.done,
                        completedAt: !child.done ? Date.now() : null,
                      })
                    }}
                    aria-label={
                      child.done
                        ? t('common.reopenAria', { name: child.title })
                        : t('common.completeAria', { name: child.title })
                    }
                  >
                    <span className="sr-only">{child.title}</span>
                  </button>
                  <span className={child.done ? 'is-struck' : ''}>{child.title}</span>
                </li>
              ))}
            </ul>
            <div className="inline-add">
              <input
                className="text-input"
                value={newSubtask}
                onChange={(event) => setNewSubtask(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void addSubtask()
                  }
                }}
                placeholder={t('taskSheet.addSubtaskPlaceholder')}
              />
              <button
                type="button"
                className="icon-btn icon-btn--bordered"
                onClick={() => void addSubtask()}
                aria-label={t('taskSheet.addSubtaskAria')}
              >
                <Plus size={16} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        )}

        {task?.id && (
          <div className="task-stats">
            <span>
              <Timer size={13} strokeWidth={1.6} />{' '}
              {t('taskSheet.focused', { time: formatMinutes(task.focusMinutes) })}
            </span>
            <span>
              <Flame size={13} strokeWidth={1.6} /> {tp('count.sessions', task.focusSessions)}
            </span>
            {task.due && <span>{relativeDay(task.due, locale)}</span>}
          </div>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={saving}>
            {task ? t('common.saveChanges') : t('taskSheet.create')}
          </button>
          {task?.id && (
            <>
              <button type="button" className="btn btn--outline" onClick={focus}>
                <Timer size={15} strokeWidth={1.7} /> {t('taskSheet.focus')}
              </button>
              <button type="button" className="btn btn--danger" onClick={() => void remove()}>
                <Trash2 size={15} strokeWidth={1.7} /> {t('common.delete')}
              </button>
            </>
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
