import { useEffect, useState } from 'react'
import { ListChecks, Pin, PinOff, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Note } from '../../db/database'
import { BottomSheet } from '../../components/ui/BottomSheet'
import { useApp } from '../../store'
import { todayKey } from '../../utils/date'

interface NoteSheetProps {
  open: boolean
  note: Note | null
  onClose: () => void
}

export const extractTags = (text: string): string[] => {
  const found = new Set<string>()
  const matches = text.matchAll(/(^|\s)#([\p{L}\p{N}_-]+)/gu)
  for (const match of matches) found.add(match[2].toLowerCase())
  return Array.from(found)
}

export function NoteSheet({ open, note, onClose }: NoteSheetProps) {
  const { t } = useApp()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitle(note?.title ?? '')
    setBody(note?.body ?? '')
    setPinned(note?.pinned ?? false)
  }, [open, note])

  const save = async () => {
    const cleanTitle = title.trim()
    const cleanBody = body.trimEnd()
    if (!cleanTitle && !cleanBody) {
      toast.error(t('noteSheet.required'))
      return
    }
    const tags = extractTags(`${cleanTitle} ${cleanBody}`)
    const payload = {
      title: cleanTitle || cleanBody.split('\n')[0].slice(0, 60),
      body: cleanBody,
      tags,
      pinned,
      updatedAt: Date.now(),
    }
    if (note?.id) {
      await db.notes.update(note.id, payload)
      toast.success(t('noteSheet.saved'))
    } else {
      await db.notes.add({
        ...payload,
        date: todayKey(),
        createdAt: Date.now(),
      })
      toast.success(t('common.noteCreated'))
    }
    onClose()
  }

  const remove = async () => {
    if (!note?.id) return
    await db.notes.delete(note.id)
    toast(t('common.noteDeleted'))
    onClose()
  }

  const insertChecklist = () => {
    setBody((current) => `${current}${current.trim() ? '\n' : ''}- [ ] `)
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={note ? t('noteSheet.titleEdit') : t('noteSheet.titleNew')}
    >
      <div className="sheet-form">
        <label className="field">
          <span className="field-label">{t('noteSheet.titleLabel')}</span>
          <input
            className="text-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('noteSheet.titlePlaceholder')}
            autoFocus
          />
        </label>

        <label className="field">
          <span className="field-label">{t('noteSheet.bodyLabel')}</span>
          <textarea
            className="text-area text-area--note"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t('noteSheet.bodyPlaceholder')}
            rows={12}
          />
        </label>

        <div className="note-tools">
          <button type="button" className="btn btn--ghost btn--sm" onClick={insertChecklist}>
            <ListChecks size={14} strokeWidth={1.7} /> {t('noteSheet.addChecklist')}
          </button>
          <button
            type="button"
            className={`btn btn--ghost btn--sm${pinned ? ' is-active' : ''}`}
            onClick={() => setPinned((value) => !value)}
          >
            {pinned ? <PinOff size={14} strokeWidth={1.7} /> : <Pin size={14} strokeWidth={1.7} />}
            {pinned ? t('noteSheet.unpin') : t('noteSheet.pin')}
          </button>
        </div>

        <div className="sheet-actions">
          <button type="button" className="btn btn--primary" onClick={() => void save()}>
            {note ? t('noteSheet.save') : t('noteSheet.create')}
          </button>
          {note?.id && (
            <button type="button" className="btn btn--danger" onClick={() => void remove()}>
              <Trash2 size={15} strokeWidth={1.7} /> {t('noteSheet.delete')}
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
