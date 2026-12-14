import { motion } from 'motion/react'
import { Flame, ListChecks, NotebookPen, Star } from 'lucide-react'
import type { MessageKey } from '../../i18n'
import { useApp, type TabId } from '../../store'

const TABS: Array<{ id: TabId; labelKey: MessageKey; Icon: typeof Star }> = [
  { id: 'today', labelKey: 'common.today', Icon: Star },
  { id: 'tasks', labelKey: 'nav.tasks', Icon: ListChecks },
  { id: 'habits', labelKey: 'nav.habits', Icon: Flame },
  { id: 'notes', labelKey: 'nav.notes', Icon: NotebookPen },
]

export function BottomNav() {
  const { tab, setTab, t } = useApp()

  return (
    <nav className="nav" aria-label={t('nav.primary')}>
      <div className="nav-inner">
        {TABS.map(({ id, labelKey, Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              className={`nav-item${active ? ' is-active' : ''}`}
              onClick={() => setTab(id)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-icon">
                <Icon size={21} strokeWidth={1.5} />
              </span>
              <span className="nav-label">{t(labelKey)}</span>
              {active && <motion.span layoutId="nav-dot" className="nav-dot" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
