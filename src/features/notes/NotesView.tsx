import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowUpRight, Pin, Plus, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Note, type Task } from '../../db/database'
import { splitInlineCode } from '../../i18n'
import { useApp } from '../../store'
import { createTask } from '../tasks/taskActions'
import { formatMonthTitle, shortDate, todayKey } from '../../utils/date'
import { CalendarCard } from './CalendarCard'
import { NoteSheet } from './NoteSheet'
import { checklistItems, NoteBody, toggleChecklistLine } from './markdown'

export function NotesView() {
  const { t, tp, locale } = useApp()
  const notes = useLiveQuery(() => db.notes.toArray(), [], [] as Note[])
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [] as Task[])
  const [selected, setSelected] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Note | null>(null)

  const monthPrefix = todayKey().slice(0, 7)
  const monthCount = notes.filter((note) => note.date.startsWith(monthPrefix)).length

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return notes
      .filter((note) => (selected ? note.date === selected : true))
      .filter((note) => {
        if (!needle) return true
        return (
          note.title.toLowerCase().includes(needle) ||
          note.body.toLowerCase().includes(needle) ||
          note.tags.some((tag) => tag.includes(needle))
        )
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
  }, [notes, selected, query])

  const openNote = (note: Note | null) => {
    setEditing(note)
    setSheetOpen(true)
  }

  const toggleLine = async (note: Note, line: number) => {
    if (!note.id) return
    await db.notes.update(note.id, {
      body: toggleChecklistLine(note.body, line),
      updatedAt: Date.now(),
    })
  }

  const promote = async (note: Note) => {
    const unchecked = checklistItems(note.body).filter((item) => !item.checked)
    const titles = unchecked.length > 0 ? unchecked.map((item) => item.text) : [note.title]
    const created: number[] = []
    for (const title of titles) {
      created.push(
        await createTask({
          title,
          due: todayKey(),
          tags: note.tags,
          priority: 'med',
        }),
      )
    }
    toast.success(tp('notes.promoted', created.length), {
      description: t('notes.promotedDesc'),
      action: {
        label: t('common.undo'),
        onClick: () => {
          void Promise.all(created.map((id) => db.tasks.delete(id)))
        },
      },
    })
  }

  const subtitle = selected
    ? t('notes.showingDate', { date: shortDate(selected, locale) })
    : t('notes.monthSubtitle', {
        month: formatMonthTitle(new Date(), locale),
        count: tp('count.notes', monthCount),
      })

  return (
    <section className="view">
      <header className="view-head view-head--actions">
        <div>
          <h1 className="view-title">{t('nav.notes')}</h1>
          <p className="view-sub">{subtitle}</p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className={`icon-btn${searchOpen ? ' is-active' : ''}`}
            aria-label={searchOpen ? t('common.closeSearch') : t('notes.searchAria')}
            onClick={() => {
              setSearchOpen((open) => !open)
              if (searchOpen) setQuery('')
            }}
          >
            <Search size={19} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--gold"
            aria-label={t('noteSheet.titleNew')}
            onClick={() => openNote(null)}
          >
            <Plus size={21} strokeWidth={1.7} />
          </button>
        </div>
      </header>

      {searchOpen && (
        <div className="search-bar">
          <Search size={16} strokeWidth={1.6} />
          <input
            className="search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('notes.searchPlaceholder')}
            autoFocus
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label={t('common.clearSearch')}
            >
              <X size={15} strokeWidth={1.8} />
            </button>
          )}
        </div>
      )}

      <CalendarCard notes={notes} tasks={tasks} selected={selected} onSelect={setSelected} />

      {selected && (
        <button type="button" className="selected-chip" onClick={() => setSelected(null)}>
          {shortDate(selected, locale)} <X size={12} strokeWidth={2} />
        </button>
      )}

      <div className="masonry">
        {visible.map((note) => {
          const hasChecklist = checklistItems(note.body).length > 0
          return (
            <article key={note.id} className={`note-card${note.pinned ? ' is-pinned' : ''}`}>
              <button type="button" className="note-title-btn" onClick={() => openNote(note)}>
                <span className="note-title">{note.title}</span>
                {note.pinned && <Pin size={12} strokeWidth={1.8} className="note-pin" />}
              </button>
              {note.tags.length > 0 && (
                <div className="note-tags">
                  {note.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="note-tag">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              <NoteBody body={note.body} compact onToggleLine={(line) => void toggleLine(note, line)} />
              <div className="note-foot">
                <span className="note-date">{shortDate(note.date, locale)}</span>
                {hasChecklist && (
                  <button type="button" className="promote" onClick={() => void promote(note)}>
                    {t('notes.promote')} <ArrowUpRight size={12} strokeWidth={2} />
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {visible.length === 0 && (
        <div className="empty-card">
          <Search size={18} strokeWidth={1.5} />
          <p>{notes.length === 0 ? t('notes.emptyNone') : t('notes.emptyFiltered')}</p>
        </div>
      )}

      <p className="view-footnote">
        {splitInlineCode(t('notes.footnote')).map((part, index) =>
          index % 2 === 1 ? (
            <span key={index} className="mono">
              {part}
            </span>
          ) : (
            <span key={index}>{part}</span>
          ),
        )}
      </p>

      <NoteSheet open={sheetOpen} note={editing} onClose={() => setSheetOpen(false)} />
      <button
        type="button"
        className="fab"
        aria-label={t('noteSheet.titleNew')}
        onClick={() => openNote(null)}
      >
        <Plus size={22} strokeWidth={1.8} />
      </button>
    </section>
  )
}
