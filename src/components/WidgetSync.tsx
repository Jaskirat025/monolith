import { useEffect, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useApp } from '../store'
import { db, type Task } from '../db/database'
import { headerDate, todayKey } from '../utils/date'
import { nativeUpdateWidget } from '../utils/native'

const EMPTY: Task[] = []

/**
 * Mirrors today's plan, localized labels and date into the Android home widget.
 * No-op on web; native widget labels are localized from JS so all six locales work.
 */
export function WidgetSync() {
  const { locale, t, monolithMinutes } = useApp()
  const tasks = useLiveQuery(() => db.tasks.toArray(), [], EMPTY)

  const snapshot = useMemo(() => {
    const today = todayKey()
    const roots = tasks
      .filter((task) => task.due === today && task.parentId === null)
      .sort((a, b) => (a.done === b.done ? a.order - b.order : a.done ? 1 : -1))
    const done = roots.filter((task) => task.done).length
    return JSON.stringify({
      date: headerDate(new Date(), locale),
      progress: t('widget.progress', { done, total: roots.length }),
      tasks: roots.slice(0, 5).map((task) => ({ t: task.title.slice(0, 80), done: task.done })),
      labels: {
        capture: t('widget.capture'),
        focus: t('widget.focus'),
        monolith: t('widget.monolith'),
        noTasks: t('widget.noTasks'),
        tileMonolith: t('widget.tileMonolith'),
        tileCapture: t('widget.tileCapture'),
        monolithMinutes: t('widget.monolithMinutes', { minutes: monolithMinutes }),
      },
    })
  }, [tasks, locale, t, monolithMinutes])

  useEffect(() => {
    void nativeUpdateWidget(snapshot)
  }, [snapshot])

  return null
}
