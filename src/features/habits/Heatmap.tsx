import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useApp } from '../../store'
import { addDays, isToday, longDate, monthsShort, startOfWeek, toKey } from '../../utils/date'
import { MOOD_KEYS } from '../../utils/moods'
import type { DayActivity } from '../../utils/streakEngine'

interface HeatmapProps {
  index: Map<string, DayActivity>
  weeks?: number
}

const CELL = 12
const GAP = 3

interface Tooltip {
  date: string
  x: number
  y: number
}

/**
 * Unified 52-week contribution grid: habit completion and closed tasks
 * share three shades of the same scale.
 */
export function Heatmap({ index, weeks = 52 }: HeatmapProps) {
  const { t, tp, locale } = useApp()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  const today = new Date()
  const start = startOfWeek(addDays(today, -7 * (weeks - 1)))
  const columns = Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)),
  )
  const shortMonths = monthsShort(locale)

  const monthMarks: Array<{ label: string; column: number }> = []
  let lastMonth = -1
  columns.forEach((column, columnIndex) => {
    const month = column[0].getMonth()
    if (month !== lastMonth) {
      monthMarks.push({ label: shortMonths[month], column: columnIndex })
      lastMonth = month
    }
  })

  useEffect(() => {
    const element = scrollRef.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [weeks])

  const active = tooltip ? index.get(tooltip.date) : undefined
  const width = weeks * (CELL + GAP) - GAP

  return (
    <div className="heatmap">
      <div
        className="heatmap-scroll"
        ref={scrollRef}
        onScroll={() => setTooltip(null)}
        aria-label={t('heatmap.aria')}
      >
        <div className="heatmap-canvas" style={{ width }}>
          <div className="heatmap-months" style={{ width }} aria-hidden="true">
            {monthMarks.map((mark) => (
              <span key={`${mark.label}-${mark.column}`} style={{ left: mark.column * (CELL + GAP) }}>
                {mark.label}
              </span>
            ))}
          </div>
          <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${weeks}, ${CELL}px)` }}>
            {columns.map((column, columnIndex) =>
              column.map((date, dayIndex) => {
                const key = toKey(date)
                const future = date.getTime() > today.getTime() && !isToday(date)
                const day = index.get(key)
                const level = future ? -1 : (day?.level ?? 0)
                return (
                  <button
                    key={`${columnIndex}-${dayIndex}`}
                    type="button"
                    className={`heat-cell heat-cell--${level}${isToday(date) ? ' is-today' : ''}`}
                    style={{ gridColumn: columnIndex + 1, gridRow: dayIndex + 1 }}
                    disabled={future}
                    aria-label={t('heatmap.cellAria', {
                      date: longDate(key, locale),
                      done: day?.habitsDone ?? 0,
                      total: day?.habitsTotal ?? 0,
                      tasks: tp('count.tasksClosed', day?.tasksClosed ?? 0),
                    })}
                    onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      setTooltip((current) =>
                        current?.date === key
                          ? null
                          : { date: key, x: rect.left + rect.width / 2, y: rect.top },
                      )
                    }}
                  />
                )
              }),
            )}
          </div>
        </div>
      </div>

      <div className="heatmap-legend" aria-hidden="true">
        <span>{t('heatmap.less')}</span>
        <i className="heat-cell heat-cell--0" />
        <i className="heat-cell heat-cell--1" />
        <i className="heat-cell heat-cell--2" />
        <span>{t('heatmap.more')}</span>
      </div>

      <AnimatePresence>
        {tooltip && (
          <motion.div
            className="heat-tooltip"
            style={{ left: tooltip.x, top: tooltip.y }}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            role="status"
          >
            <strong>{longDate(tooltip.date, locale)}</strong>
            <span>
              {t('heatmap.habitsStat', {
                done: active?.habitsDone ?? 0,
                total: active?.habitsTotal ?? 0,
              })}{' '}
              · {tp('count.tasksClosed', active?.tasksClosed ?? 0)}
            </span>
            <span>
              {active?.mood
                ? t('heatmap.mood', { mood: t(MOOD_KEYS[active.mood - 1]) })
                : t('heatmap.noMood')}
              {active?.rest ? ` · ${t('habits.restDay')}` : ''}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
