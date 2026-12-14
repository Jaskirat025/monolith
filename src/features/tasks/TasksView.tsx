import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Task } from '../../db/database'
import type { MessageKey } from '../../i18n'
import { addDays, toKey, todayKey } from '../../utils/date'
import { celebrate } from '../../utils/celebrate'
import { playChime } from '../../utils/sound'
import { useApp } from '../../store'
import { TaskCard } from './TaskCard'
import { TaskSheet } from './TaskSheet'
import { rescheduleTask, revertTaskStates, toggleTask } from './taskActions'

type Filter = 'all' | 'today' | 'high'

const FILTERS: Array<{ value: Filter; labelKey: MessageKey }> = [
  { value: 'all', labelKey: 'tasks.filter.all' },
  { value: 'today', labelKey: 'common.today' },
  { value: 'high', labelKey: 'tasks.filter.high' },
]

export function TasksView() {
  const { t } = useApp()
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], [] as Task[])
  const [filter, setFilter] = useState<Filter>('all')
  const [tag, setTag] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetTask, setSheetTask] = useState<Task | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const today = todayKey()
  const tomorrow = toKey(addDays(new Date(), 1))
  const roots = tasks.filter((task) => task.parentId === null)
  const activeCount = roots.filter((task) => !task.done).length
  const doneCount = roots.filter((task) => task.done).length

  const tags = useMemo(() => {
    const set = new Set<string>()
    tasks.forEach((task) => task.tags.forEach((value) => set.add(value)))
    return Array.from(set).slice(0, 8)
  }, [tasks])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return roots
      .filter((task) => {
        if (filter === 'today') return task.due === today
        if (filter === 'high') return task.priority === 'high'
        return true
      })
      .filter((task) => (tag ? task.tags.includes(tag) : true))
      .filter((task) => {
        if (!needle) return true
        return (
          task.title.toLowerCase().includes(needle) ||
          task.notes.toLowerCase().includes(needle) ||
          task.tags.some((value) => value.includes(needle))
        )
      })
      .sort((a, b) => a.order - b.order)
  }, [roots, filter, tag, query, today])

  const openTask = (task: Task | null) => {
    setSheetTask(task)
    setSheetOpen(true)
  }

  const handleToggle = async (task: Task) => {
    const changes = await toggleTask(task)
    const willBeDone = !task.done
    if (willBeDone && task.due === today) {
      const remaining = roots.filter((entry) => entry.due === today && !entry.done && entry.id !== task.id)
      if (remaining.length === 0 && roots.some((entry) => entry.due === today)) {
        playChime('streak')
        celebrate()
        toast.success(t('tasks.todayClosedTitle'), { description: t('tasks.todayClosedDesc') })
        return
      }
    }
    toast(willBeDone ? t('today.taskCompleted') : t('today.taskReopened'), {
      description: task.title,
      action: { label: t('common.undo'), onClick: () => void revertTaskStates(changes) },
    })
  }

  const handleTomorrow = async (task: Task) => {
    const previous = await rescheduleTask(task, tomorrow)
    toast(t('today.movedTomorrow'), {
      description: task.title,
      action: {
        label: t('common.undo'),
        onClick: () => {
          if (task.id) void db.tasks.update(task.id, { due: previous })
        },
      },
    })
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = visible.findIndex((task) => task.id === active.id)
    const newIndex = visible.findIndex((task) => task.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const reordered = arrayMove(visible, oldIndex, newIndex)
    await db.tasks.bulkPut(
      reordered.map((task, index) => ({ ...task, order: index })),
    )
  }

  return (
    <section className="view">
      <header className="view-head view-head--actions">
        <div>
          <h1 className="view-title">{t('nav.tasks')}</h1>
          <p className="view-sub">
            {t('tasks.subtitle', { active: activeCount, done: doneCount })}
          </p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className={`icon-btn${searchOpen ? ' is-active' : ''}`}
            aria-label={searchOpen ? t('common.closeSearch') : t('tasks.searchAria')}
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
            aria-label={t('taskSheet.titleNew')}
            onClick={() => openTask(null)}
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
            placeholder={t('tasks.searchPlaceholder')}
            autoFocus
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label={t('common.clearSearch')}>
              <X size={15} strokeWidth={1.8} />
            </button>
          )}
        </div>
      )}

      <div className="filter-pills">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`chip${filter === option.value && !tag ? ' is-active' : ''}`}
            onClick={() => {
              setFilter(option.value)
              setTag(null)
            }}
          >
            {t(option.labelKey)}
          </button>
        ))}
        {tags.map((value) => (
          <button
            key={value}
            type="button"
            className={`chip${tag === value ? ' is-active' : ''}`}
            onClick={() => setTag((current) => (current === value ? null : value))}
          >
            {value}
          </button>
        ))}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void handleDragEnd(event)}>
        <SortableContext items={visible.map((task) => task.id ?? task.title)} strategy={verticalListSortingStrategy}>
          <div className="stack">
            {visible.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                subtasks={tasks.filter((child) => child.parentId === task.id)}
                sortable
                onOpen={openTask}
                onToggle={(next) => void handleToggle(next)}
                onTomorrow={(next) => void handleTomorrow(next)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {visible.length === 0 && (
        <div className="empty-card">
          <Search size={18} strokeWidth={1.5} />
          <p>{tasks.length === 0 ? t('tasks.emptyNone') : t('tasks.emptyFiltered')}</p>
        </div>
      )}

      <p className="view-footnote">{t('tasks.footnote')}</p>

      <TaskSheet
        open={sheetOpen}
        task={sheetTask}
        subtasks={sheetTask?.id ? tasks.filter((task) => task.parentId === sheetTask.id) : []}
        onClose={() => setSheetOpen(false)}
      />
    </section>
  )
}
