import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { db, type Habit, type HabitIcon, type HabitType } from '../../db/database'
import { BottomSheet } from '../../components/ui/BottomSheet'
import type { MessageKey } from '../../i18n'
import { unitLabel } from '../../i18n/units'
import { useApp } from '../../store'
import { HABIT_ICONS, HABIT_ICON_OPTIONS } from './habitIcons'

interface HabitSheetProps {
  open: boolean
  habit: Habit | null
  onClose: () => void
}

const TYPES: Array<{ value: HabitType; labelKey: MessageKey }> = [
  { value: 'boolean', labelKey: 'habitSheet.typeCheck' },
  { value: 'numeric', labelKey: 'habitSheet.typeSteps' },
  { value: 'timed', labelKey: 'habitSheet.typeTime' },
]

const ICON_KEYS: Record<HabitIcon, MessageKey> = {
  droplet: 'habitIcon.droplet',
  book: 'habitIcon.book',
  lotus: 'habitIcon.lotus',
  run: 'habitIcon.run',
  hourglass: 'habitIcon.hourglass',
  flame: 'habitIcon.flame',
  moon: 'habitIcon.moon',
  target: 'habitIcon.target',
}

const defaultsFor = (type: HabitType): { target: number; unit: string; step: number } => {
  if (type === 'numeric') return { target: 8, unit: 'glasses', step: 1 }
  if (type === 'timed') return { target: 30, unit: 'min', step: 5 }
  return { target: 1, unit: '', step: 1 }
}

export function HabitSheet({ open, habit, onClose }: HabitSheetProps) {
  const { t, locale } = useApp()
  const [name, setName] = useState('')
  const [type, setType] = useState<HabitType>('boolean')
  const [icon, setIcon] = useState<HabitIcon>('target')
  const [target, setTarget] = useState('8')
  const [unit, setUnit] = useState('glasses')
  const [step, setStep] = useState('1')

  useEffect(() => {
    if (!open) return
    setName(habit?.name ?? '')
    setType(habit?.type ?? 'boolean')
    setIcon(habit?.icon ?? 'target')
    setTarget(String(habit?.target ?? 1))
    setUnit(habit?.unit ?? '')
    setStep(String(habit?.step ?? 1))
  }, [open, habit])

  const changeType = (next: HabitType) => {
    setType(next)
    if (!habit) {
      const defaults = defaultsFor(next)
      setTarget(String(defaults.target))
      setUnit(defaults.unit)
      setStep(String(defaults.step))
    }
  }

  const save = async () => {
    if (!name.trim()) {
      toast.error(t('habitSheet.nameRequired'))
      return
    }
    const numericTarget = Number.parseFloat(target.replace(',', '.'))
    const nextTarget = type === 'boolean' ? 1 : Number.isFinite(numericTarget) && numericTarget > 0 ? numericTarget : 1
    const payload = {
      name: name.trim(),
      type,
      icon,
      target: nextTarget,
      unit: type === 'boolean' ? '' : type === 'timed' ? 'min' : unit.trim(),
      step: Math.max(0.5, Number.parseFloat(step.replace(',', '.')) || 1),
    }
    if (habit?.id) {
      await db.habits.update(habit.id, payload)
      toast.success(t('common.habitUpdated'))
    } else {
      const count = await db.habits.count()
      await db.habits.add({
        ...payload,
        order: count,
        createdAt: Date.now(),
        archived: false,
      })
      toast.success(t('common.habitCreated'))
    }
    onClose()
  }

  const remove = async () => {
    if (!habit?.id) return
    await db.transaction('rw', db.habits, db.habitLogs, async () => {
      await db.habitLogs.where('habitId').equals(habit.id as number).delete()
      await db.habits.delete(habit.id as number)
    })
    toast(t('common.habitDeleted'))
    onClose()
  }

  const displayedUnit = type === 'timed' ? unitLabel('min', locale) : unitLabel(unit, locale)

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={habit ? t('habitSheet.titleEdit') : t('habitSheet.titleNew')}
    >
      <div className="sheet-form">
        <label className="field">
          <span className="field-label">{t('habitSheet.name')}</span>
          <input
            className="text-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('habitSheet.namePlaceholder')}
            autoFocus
          />
        </label>

        <div className="field">
          <span className="field-label">{t('habitSheet.tracking')}</span>
          <div className="segmented" role="group" aria-label={t('habitSheet.typeAria')}>
            {TYPES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`segment${type === option.value ? ' is-active' : ''}`}
                onClick={() => changeType(option.value)}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">{t('habitSheet.icon')}</span>
          <div className="icon-picker">
            {HABIT_ICON_OPTIONS.map((option) => {
              const Icon = HABIT_ICONS[option]
              return (
                <button
                  key={option}
                  type="button"
                  className={`icon-option${icon === option ? ' is-active' : ''}`}
                  onClick={() => setIcon(option)}
                  aria-label={t(ICON_KEYS[option])}
                  aria-pressed={icon === option}
                >
                  <Icon size={17} strokeWidth={1.6} />
                </button>
              )
            })}
          </div>
        </div>

        {type !== 'boolean' && (
          <div className="field-row">
            <label className="field">
              <span className="field-label">
                {type === 'timed' ? t('habitSheet.targetMinutes') : t('habitSheet.target')}
              </span>
              <input
                className="text-input text-input--mono"
                inputMode="decimal"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">{t('habitSheet.unit')}</span>
              <input
                className="text-input"
                value={displayedUnit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder={
                  type === 'timed'
                    ? t('habitSheet.unitPlaceholderTimed')
                    : t('habitSheet.unitPlaceholderNumeric')
                }
                disabled={type === 'timed'}
              />
            </label>
          </div>
        )}

        {type === 'numeric' && (
          <label className="field">
            <span className="field-label">{t('habitSheet.increment')}</span>
            <input
              className="text-input text-input--mono"
              inputMode="decimal"
              value={step}
              onChange={(event) => setStep(event.target.value)}
            />
          </label>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn btn--primary" onClick={() => void save()}>
            {habit ? t('common.saveChanges') : t('habitSheet.create')}
          </button>
          {habit?.id && (
            <button type="button" className="btn btn--danger" onClick={() => void remove()}>
              <Trash2 size={15} strokeWidth={1.7} /> {t('habitSheet.delete')}
            </button>
          )}
        </div>

        <p className="sheet-note">{t('habitSheet.note')}</p>
      </div>
    </BottomSheet>
  )
}
