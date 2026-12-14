import { BookOpen, Droplet, Flame, Flower2, Footprints, Hourglass, Moon, Target, type LucideIcon } from 'lucide-react'
import type { HabitIcon } from '../../db/database'

export const HABIT_ICONS: Record<HabitIcon, LucideIcon> = {
  droplet: Droplet,
  book: BookOpen,
  lotus: Flower2,
  run: Footprints,
  hourglass: Hourglass,
  flame: Flame,
  moon: Moon,
  target: Target,
}

export const HABIT_ICON_OPTIONS: HabitIcon[] = [
  'droplet',
  'book',
  'lotus',
  'run',
  'hourglass',
  'flame',
  'moon',
  'target',
]
