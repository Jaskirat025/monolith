import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Note, Task } from '../../db/database'
import { useApp } from '../../store'
import {
  addDays,
  addMonths,
  formatMonthTitle,
  fromKey,
  monthWeeks,
  startOfWeek,
  toKey,
  todayKey,
  weekdayInitials,
  weekDates,
} from '../../utils/date'

interface CalendarCardProps {
  notes: Note[]
  tasks: Task[]
  selected: string | null
  onSelect: (key: string | null) => void
}

/** 7-day strip that expands into a full monthly grid. */
export function CalendarCard({ notes, tasks, selected, onSelect }: CalendarCardProps) {
  const { t, locale } = useApp()
  const today = todayKey()
  const [expanded, setExpanded] = useState(false)
  const [anchor, setAnchor] = useState(() => fromKey(selected ?? today))
  const [month, setMonth] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }))
  const initials = weekdayInitials(locale)

  const marked = new Set<string>()
  tasks.forEach((task) => {
    if (task.due) marked.add(task.due)
  })
  notes.forEach((note) => marked.add(note.date))

  const week = weekDates(anchor)
  const activeKey = selected ?? today

  const shiftWeek = (direction: -1 | 1) => {
    const next = addDays(anchor, direction * 7)
    setAnchor(next)
    setMonth({ year: next.getFullYear(), month: next.getMonth() })
  }

  const shiftMonth = (direction: -1 | 1) => {
    const next = addMonths(new Date(month.year, month.month, 1), direction)
    setMonth({ year: next.getFullYear(), month: next.getMonth() })
  }

  const rows = monthWeeks(month.year, month.month)

  return (
    <div className="card calendar-card">
      <div className="card-head">
        <span className="section-label">{t('calendar.agenda')}</span>
        <button
          type="button"
          className={`calendar-toggle${expanded ? ' is-active' : ''}`}
          onClick={() => setExpanded((value) => !value)}
          aria-pressed={expanded}
        >
          {expanded ? t('calendar.weekView') : t('calendar.monthView')}
        </button>
      </div>

      {!expanded && (
        <div className="calendar-strip">
          <button
            type="button"
            className="calendar-nav"
            aria-label={t('calendar.previousWeek')}
            onClick={() => shiftWeek(-1)}
          >
            <ChevronLeft size={15} strokeWidth={1.8} />
          </button>
          <div className="calendar-days">
            {week.map((day) => {
              const key = toKey(day)
              const active = key === activeKey
              return (
                <button
                  key={key}
                  type="button"
                  className={`cal-day${active ? ' is-active' : ''}${key === today ? ' is-today' : ''}`}
                  onClick={() => {
                    setAnchor(day)
                    onSelect(selected === key ? null : key)
                  }}
                  aria-pressed={active}
                >
                  <span className="cal-letter">{initials[(day.getDay() + 6) % 7]}</span>
                  <span className="cal-number">{day.getDate()}</span>
                  <span className={`cal-dot${marked.has(key) ? ' is-on' : ''}`} />
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className="calendar-nav"
            aria-label={t('calendar.nextWeek')}
            onClick={() => shiftWeek(1)}
          >
            <ChevronRight size={15} strokeWidth={1.8} />
          </button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="calendar-month"
          >
            <div className="calendar-month-head">
              <button
                type="button"
                className="calendar-nav"
                aria-label={t('calendar.previousMonth')}
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={15} strokeWidth={1.8} />
              </button>
              <span className="calendar-month-title">
                {formatMonthTitle(new Date(month.year, month.month, 1), locale)}
              </span>
              <button
                type="button"
                className="calendar-nav"
                aria-label={t('calendar.nextMonth')}
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={15} strokeWidth={1.8} />
              </button>
            </div>
            <div className="month-grid">
              {initials.map((letter, index) => (
                <span key={`head-${index}`} className="month-weekday">
                  {letter}
                </span>
              ))}
              {rows.flat().map((day, index) => {
                if (!day) return <span key={`empty-${index}`} className="month-cell month-cell--empty" />
                const key = toKey(day)
                return (
                  <button
                    key={key}
                    type="button"
                    className={`month-cell${key === activeKey ? ' is-active' : ''}${key === today ? ' is-today' : ''}`}
                    onClick={() => {
                      setAnchor(day)
                      onSelect(selected === key ? null : key)
                    }}
                  >
                    <span>{day.getDate()}</span>
                    {marked.has(key) && <i className="month-dot" />}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className="calendar-today"
              onClick={() => {
                const now = new Date()
                setAnchor(startOfWeek(now))
                setMonth({ year: now.getFullYear(), month: now.getMonth() })
                onSelect(todayKey())
              }}
            >
              {t('calendar.jumpToday')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
