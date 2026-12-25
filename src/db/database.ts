import Dexie, { type Table } from 'dexie'
import { isDemoMode } from '../utils/demo'

export type Priority = 'high' | 'med' | 'low'
export type HabitType = 'boolean' | 'numeric' | 'timed'
export type HabitIcon =
  | 'droplet'
  | 'book'
  | 'lotus'
  | 'run'
  | 'hourglass'
  | 'flame'
  | 'moon'
  | 'target'
export type Recurrence = 'daily' | 'weekdays' | null

export interface Task {
  id?: number
  title: string
  notes: string
  done: boolean
  priority: Priority
  tags: string[]
  due: string | null
  time: string | null
  recurrence: Recurrence
  parentId: number | null
  order: number
  createdAt: number
  completedAt: number | null
  focusMinutes: number
  focusSessions: number
}

export interface Habit {
  id?: number
  name: string
  icon: HabitIcon
  type: HabitType
  /** Boolean: 1. Numeric: amount in `unit`. Timed: minutes. */
  target: number
  unit: string
  step: number
  order: number
  createdAt: number
  archived: boolean
}

export interface HabitLog {
  id?: number
  habitId: number
  /** YYYY-MM-DD */
  date: string
  value: number
  completed: boolean
  updatedAt: number
  /** True when the day was restored with the gentle repair action. */
  repaired?: boolean
}

export interface Note {
  id?: number
  title: string
  body: string
  tags: string[]
  pinned: boolean
  /** YYYY-MM-DD */
  date: string
  createdAt: number
  updatedAt: number
}

export interface FocusSession {
  id?: number
  taskId: number | null
  habitId: number | null
  title: string
  minutes: number
  startedAt: number
  endedAt: number
  /** YYYY-MM-DD */
  date: string
  /** True when the session ran inside Monolith Mode. */
  monolith?: boolean
}

export interface MoodLog {
  id?: number
  /** YYYY-MM-DD */
  date: string
  /** 1 = Drained … 5 = In Flow */
  level: 1 | 2 | 3 | 4 | 5
  note?: string
}

export class MonolithDB extends Dexie {
  tasks!: Table<Task, number>
  habits!: Table<Habit, number>
  habitLogs!: Table<HabitLog, number>
  notes!: Table<Note, number>
  focusSessions!: Table<FocusSession, number>
  moodLogs!: Table<MoodLog, number>

  constructor() {
    super(isDemoMode() ? 'monolith-demo' : 'monolith')
    this.version(1).stores({
      tasks: '++id, done, due, priority, parentId, order, createdAt, completedAt',
      habits: '++id, order, archived',
      habitLogs: '++id, &[habitId+date], habitId, date',
      notes: '++id, date, updatedAt, pinned',
      focusSessions: '++id, date, startedAt, taskId, habitId',
      moodLogs: '++id, &date',
    })
  }
}

export const db = new MonolithDB()

export const TABLE_NAMES = [
  'tasks',
  'habits',
  'habitLogs',
  'notes',
  'focusSessions',
  'moodLogs',
] as const

export type TableName = (typeof TABLE_NAMES)[number]
