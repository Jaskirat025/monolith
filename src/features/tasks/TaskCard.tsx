import { useMemo, useRef } from 'react'
import { motion, useMotionValue } from 'motion/react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarClock, Check, GripVertical, Maximize2, Pause, Play, Timer } from 'lucide-react'
import type { Task } from '../../db/database'
import { formatClock } from '../../utils/date'
import { useApp } from '../../store'

interface TaskCardProps {
  task: Task
  subtasks?: Task[]
  onOpen: (task: Task) => void
  onToggle: (task: Task) => void
  onTomorrow?: (task: Task) => void
  sortable?: boolean
}

export function TaskCard({
  task,
  subtasks = [],
  onOpen,
  onToggle,
  onTomorrow,
  sortable = false,
}: TaskCardProps) {
  const { timer, isTimerFor, startTimer, pauseTimer, resumeTimer, setAmbientOpen, t, tp } = useApp()
  const x = useMotionValue(0)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)

  const sortableState = useSortable({ id: task.id ?? `task-${task.title}`, disabled: !sortable })
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortableState

  const active = task.id ? isTimerFor(task.id) : false
  const running = active && timer.status === 'running'

  const meta = useMemo(() => {
    const parts: string[] = []
    if (task.time) parts.push(task.time)
    task.tags.forEach((tag) => parts.push(`#${tag}`))
    if (subtasks.length > 0) parts.push(tp('count.subtasks', subtasks.length))
    return parts
  }, [task.time, task.tags, subtasks.length, tp])

  const style = sortable
    ? {
        transform: CSS.Transform.toString(transform),
        transition,
      }
    : undefined

  const handleFocus = () => {
    if (!task.id) return
    if (active) {
      setAmbientOpen(true)
      return
    }
    startTimer(25, { title: task.title, taskId: task.id, habitId: null })
  }

  const handleDragEnd = (_event: unknown, info: { offset: { x: number; y: number } }) => {
    const offsetX = info.offset.x
    if (offsetX <= -64 && onTomorrow && !task.done) onTomorrow(task)
    else if (offsetX >= 64 && !task.done) onToggle(task)
  }

  return (
    <div
      ref={sortable ? setNodeRef : undefined}
      style={style}
      className={`task-card${task.done ? ' is-done' : ''}${isDragging ? ' is-dragging' : ''}`}
      data-priority={task.priority}
    >
      <div className="swipe-track">
        <div className="swipe-action swipe-action--right" aria-hidden="true">
          <Check size={17} strokeWidth={1.8} />
          {t('taskCard.completeAction')}
        </div>
        <div className="swipe-action swipe-action--left" aria-hidden="true">
          <CalendarClock size={17} strokeWidth={1.6} />
          {t('common.tomorrow')}
        </div>

        <motion.div
          className="task-surface"
          drag="x"
          style={{ x }}
          dragConstraints={{ left: -110, right: 110 }}
          dragElastic={0.14}
          dragDirectionLock
          dragSnapToOrigin
          onDragStart={(event) => {
            const point = 'touches' in event ? event.touches[0] : event
            pointerStart.current = point ? { x: point.clientX, y: point.clientY } : null
          }}
          onDragEnd={handleDragEnd}
        >
          <button
            type="button"
            className="check"
            role="checkbox"
            aria-checked={task.done}
            aria-label={
              task.done
                ? t('common.reopenAria', { name: task.title })
                : t('common.completeAria', { name: task.title })
            }
            onClick={(event) => {
              event.stopPropagation()
              onToggle(task)
            }}
          >
            {task.done && <Check size={13} strokeWidth={3} />}
          </button>

          <button type="button" className="task-body" onClick={() => onOpen(task)}>
            <span className="task-title">{task.title}</span>
            <span className="task-meta">
              {task.priority === 'high' && <span className="priority-badge">{t('priority.high')}</span>}
              {meta.length > 0 && <span className="task-meta-text">{meta.join(' · ')}</span>}
              {task.done && task.focusMinutes > 0 && (
                <span className="task-meta-text">
                  {t('taskCard.focusMeta', { minutes: task.focusMinutes })}
                </span>
              )}
            </span>
          </button>

          <div className={`focus-pill${active ? ' is-active' : ''}`}>
            <button
              type="button"
              className="focus-time"
              onClick={(event) => {
                event.stopPropagation()
                handleFocus()
              }}
              aria-label={active ? t('taskCard.openAmbientAria') : t('taskCard.startFocusAria')}
            >
              {active ? (
                <>
                  <span className="focus-time-value">{formatClock(timer.remaining)}</span>
                  <Maximize2 size={12} strokeWidth={1.8} className="focus-expand" />
                </>
              ) : (
                <>
                  <Timer size={13} strokeWidth={1.7} />
                  <span className="focus-time-value">25:00</span>
                </>
              )}
            </button>
            {active && (
              <button
                type="button"
                className="focus-toggle"
                aria-label={running ? t('taskCard.pauseFocusAria') : t('taskCard.resumeFocusAria')}
                onClick={(event) => {
                  event.stopPropagation()
                  if (running) pauseTimer()
                  else resumeTimer()
                }}
              >
                {running ? <Pause size={12} strokeWidth={2.2} /> : <Play size={12} strokeWidth={2.2} />}
              </button>
            )}
          </div>

          {sortable && (
            <button
              type="button"
              className="drag-handle"
              aria-label={t('common.reorderAria', { name: task.title })}
              {...attributes}
              {...listeners}
            >
              <GripVertical size={16} strokeWidth={1.5} />
            </button>
          )}
        </motion.div>
      </div>

      {subtasks.length > 0 && (
        <ul className="subtasks">
          {subtasks.map((child) => (
            <li key={child.id} className="subtask">
              <span className="subtask-tree" aria-hidden="true" />
              <button
                type="button"
                className={`check check--sm${child.done ? ' is-checked' : ''}`}
                role="checkbox"
                aria-checked={child.done}
                aria-label={
                  child.done
                    ? t('common.reopenAria', { name: child.title })
                    : t('common.completeAria', { name: child.title })
                }
                onClick={(event) => {
                  event.stopPropagation()
                  onToggle(child)
                }}
              >
                {child.done && <Check size={11} strokeWidth={3} />}
              </button>
              <button type="button" className="subtask-title" onClick={() => onOpen(child)}>
                {child.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
