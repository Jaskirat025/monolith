/**
 * Interoperability: export to Obsidian-ready Markdown/CSV in a ZIP and to ICS,
 * import from Markdown (Notion/Obsidian), CSV (Todoist/TickTick/Notion) and ZIP.
 * Everything runs locally; nothing is uploaded.
 */
import { strFromU8, unzipSync, zipSync } from 'fflate'
import {
  db,
  type FocusSession,
  type Habit,
  type HabitLog,
  type MoodLog,
  type Note,
  type Task,
} from '../db/database'
import { translate, type Locale } from '../i18n'
import { addDays, fromKey, toKey, todayKey } from './date'
import { habitStrength } from './habitStrength'

export interface ExportInput {
  tasks: Task[]
  habits: Habit[]
  habitLogs: HabitLog[]
  notes: Note[]
  moods: MoodLog[]
  sessions: FocusSession[]
}

const csvCell = (value: string | number | boolean | null | undefined): string => {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const csvLine = (cells: Array<string | number | boolean | null | undefined>): string =>
  cells.map(csvCell).join(',')

const slugify = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'note'

const yamlString = (value: string): string => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\s*\n\s*/g, ' ')}"`

const buildTasksMarkdown = (tasks: Task[]): string => {
  const byParent = new Map<number | null, Task[]>()
  const ids = new Set(tasks.map((task) => task.id).filter((id): id is number => typeof id === 'number'))
  tasks.forEach((task) => {
    const parent = task.parentId !== null && ids.has(task.parentId) ? task.parentId : null
    const bucket = byParent.get(parent) ?? []
    bucket.push(task)
    byParent.set(parent, bucket)
  })
  const sort = (list: Task[]): Task[] =>
    [...list].sort((a, b) => (a.done === b.done ? a.order - b.order : a.done ? 1 : -1))

  const lines: string[] = ['# Tasks', '']
  const emit = (task: Task, depth: number): void => {
    const pad = '  '.repeat(depth)
    const parts: string[] = [`- [${task.done ? 'x' : ' '}] ${task.title}`]
    const meta: string[] = []
    if (task.due) meta.push(`due: ${task.due}${task.time ? ` ${task.time}` : ''}`)
    meta.push(`priority: ${task.priority}`)
    if (task.tags.length > 0) meta.push(task.tags.map((tag) => `#${tag}`).join(' '))
    if (task.focusMinutes > 0) meta.push(`focus: ${task.focusMinutes}m`)
    lines.push(`${pad}${parts.join('')}${meta.length > 0 ? ` — ${meta.join(' · ')}` : ''}`)
    if (task.notes.trim()) {
      task.notes
        .split('\n')
        .forEach((noteLine) => lines.push(`${pad}  > ${noteLine}`))
    }
    sort(byParent.get(task.id as number) ?? []).forEach((child) => emit(child, depth + 1))
  }
  sort(byParent.get(null) ?? []).forEach((task) => emit(task, 0))
  if (tasks.length === 0) lines.push('_No tasks yet._')
  lines.push('')
  return lines.join('\n')
}

const buildHabitsMarkdown = (habits: Habit[], logs: HabitLog[], today: string): string => {
  const lines: string[] = ['# Habits', '']
  if (habits.length === 0) lines.push('_No habits yet._', '')
  habits.forEach((habit) => {
    const strength = Math.round(habitStrength(habit, logs, today) * 100)
    const completed = logs.filter((log) => log.habitId === habit.id && log.completed).length
    const target = habit.type === 'boolean' ? 'check' : `${habit.target} ${habit.unit}`.trim()
    lines.push(
      `- **${habit.name}** — ${target} · strength ${strength}% · ${completed} completed${habit.archived ? ' · archived' : ''}`,
    )
  })
  lines.push('')
  return lines.join('\n')
}

const buildNoteMarkdown = (note: Note): string => {
  const fm = [
    '---',
    `title: ${yamlString(note.title)}`,
    `date: ${note.date}`,
    `tags: [${note.tags.map((tag) => yamlString(tag)).join(', ')}]`,
    `pinned: ${note.pinned ? 'true' : 'false'}`,
    '---',
    '',
    `# ${note.title}`,
    '',
    note.body.trim(),
    '',
  ]
  return fm.join('\n')
}

export function buildMarkdownZip(input: ExportInput): { blob: Blob; filename: string } {
  const today = todayKey()
  const files: Record<string, Uint8Array> = {}
  const readme = [
    '# MONOLITH export',
    '',
    `Exported: ${new Date().toISOString()}`,
    '',
    `- Tasks: ${input.tasks.length}`,
    `- Habits: ${input.habits.length}`,
    `- Notes: ${input.notes.length}`,
    `- Focus sessions: ${input.sessions.length}`,
    `- Mood entries: ${input.moods.length}`,
    '',
    'Everything here is plain Markdown and CSV. Point Obsidian (or any editor) at the `notes/` folder.',
    'Re-import this ZIP from MONOLITH → Settings → Interoperability.',
    '',
    'MONOLITH is offline-first: no account, no cloud, no AI. Apache-2.0.',
    '',
  ].join('\n')
  files['README.md'] = new TextEncoder().encode(readme)
  files['tasks.md'] = new TextEncoder().encode(buildTasksMarkdown(input.tasks))
  files['habits.md'] = new TextEncoder().encode(buildHabitsMarkdown(input.habits, input.habitLogs, today))

  const usedNames = new Set<string>()
  input.notes.forEach((note, index) => {
    const base = `${slugify(note.title)}-${note.date}`
    let name = `${base}.md`
    let suffix = 2
    while (usedNames.has(name)) {
      name = `${base}-${suffix}.md`
      suffix += 1
    }
    usedNames.add(name)
    files[`notes/${String(index + 1).padStart(3, '0')}-${name}`] = new TextEncoder().encode(buildNoteMarkdown(note))
  })

  const habitName = new Map<number, string>()
  input.habits.forEach((habit) => {
    if (habit.id) habitName.set(habit.id, habit.name)
  })
  const habitLogsCsv = [
    csvLine(['habit', 'date', 'value', 'completed', 'repaired']),
    ...input.habitLogs.map((log) =>
      csvLine([habitName.get(log.habitId) ?? log.habitId, log.date, log.value, log.completed, Boolean(log.repaired)]),
    ),
  ].join('\n')
  files['habit-logs.csv'] = new TextEncoder().encode(habitLogsCsv)

  const taskTitle = new Map<number, string>()
  input.tasks.forEach((task) => {
    if (task.id) taskTitle.set(task.id, task.title)
  })
  const focusCsv = [
    csvLine(['date', 'title', 'minutes', 'monolith', 'task']),
    ...input.sessions.map((session) =>
      csvLine([
        session.date,
        session.title,
        session.minutes,
        Boolean(session.monolith),
        session.taskId ? taskTitle.get(session.taskId) ?? '' : '',
      ]),
    ),
  ].join('\n')
  files['focus-sessions.csv'] = new TextEncoder().encode(focusCsv)

  const moodCsv = [csvLine(['date', 'level', 'note']), ...input.moods.map((mood) => csvLine([mood.date, mood.level, mood.note ?? '']))].join('\n')
  files['mood.csv'] = new TextEncoder().encode(moodCsv)

  const zipped = zipSync(files, { level: 6 })
  const blob = new Blob([zipped as BlobPart], { type: 'application/zip' })
  return { blob, filename: `monolith-export-${today}.zip` }
}

/* ------------------------------- ICS export ------------------------------- */

const icsEscape = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')

const icsFold = (line: string): string => {
  // RFC 5545: fold at 75 octets. Chunk conservatively to keep UTF-8 intact.
  const encoder = new TextEncoder()
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ''
  let currentBytes = 0
  let limit = 75
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (currentBytes + bytes > limit) {
      parts.push(current)
      current = char
      currentBytes = bytes
      limit = 74 // continuation lines start with a space
    } else {
      current += char
      currentBytes += bytes
    }
  }
  if (current) parts.push(current)
  return parts.join('\r\n ')
}

const compactDate = (date: Date): string =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`

const compactStamp = (date: Date): string =>
  `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}T${String(
    date.getUTCHours(),
  ).padStart(2, '0')}${String(date.getUTCMinutes()).padStart(2, '0')}${String(date.getUTCSeconds()).padStart(2, '0')}Z`

export function buildIcs(tasks: Task[]): { blob: Blob; filename: string } {
  const now = new Date()
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MONOLITH//Offline-first command center//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:MONOLITH',
  ]
  tasks
    .filter((task) => Boolean(task.due))
    .forEach((task) => {
      const due = task.due as string
      const base = fromKey(due)
      const id = task.id ?? `x${Math.abs(hashCode(task.title))}`
      lines.push('BEGIN:VEVENT')
      lines.push(`UID:monolith-task-${id}@monolith.local`)
      lines.push(`DTSTAMP:${compactStamp(now)}`)
      if (task.time) {
        const [hh, mm] = task.time.split(':').map(Number)
        const start = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hh || 0, mm || 0, 0)
        const end = new Date(start.getTime() + 30 * 60_000)
        lines.push(`DTSTART:${compactDate(start)}T${String(hh || 0).padStart(2, '0')}${String(mm || 0).padStart(2, '0')}00`)
        lines.push(
          `DTEND:${compactDate(end)}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`,
        )
      } else {
        const next = addDays(base, 1)
        lines.push(`DTSTART;VALUE=DATE:${compactDate(base)}`)
        lines.push(`DTEND;VALUE=DATE:${compactDate(next)}`)
      }
      lines.push(`SUMMARY:${icsEscape(task.title)}`)
      const descriptionParts: string[] = []
      if (task.notes.trim()) descriptionParts.push(task.notes.trim())
      descriptionParts.push(`Priority: ${task.priority}`)
      if (task.tags.length > 0) descriptionParts.push(`Tags: ${task.tags.map((tag) => `#${tag}`).join(' ')}`)
      lines.push(`DESCRIPTION:${icsEscape(descriptionParts.join('\n'))}`)
      if (task.tags.length > 0) lines.push(`CATEGORIES:${task.tags.map((tag) => icsEscape(tag)).join(',')}`)
      if (task.done) lines.push('X-MONOLITH-DONE:TRUE')
      lines.push('END:VEVENT')
    })
  lines.push('END:VCALENDAR')
  const text = `${lines.map(icsFold).join('\r\n')}\r\n`
  return { blob: new Blob([text], { type: 'text/calendar;charset=utf-8' }), filename: `monolith-calendar-${todayKey()}.ics` }
}

const hashCode = (value: string): number => {
  let hash = 0
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) | 0
  return hash
}

/* ------------------------------ Markdown import ---------------------------- */

interface ParsedFrontmatter {
  meta: Record<string, string | string[]>
  body: string
}

const splitFrontmatter = (raw: string): ParsedFrontmatter => {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (!text.startsWith('---\n') && text.trim() !== '---') {
    return { meta: {}, body: text }
  }
  const lines = text.split('\n')
  if (lines[0].trim() !== '---') return { meta: {}, body: text }
  let end = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---' || lines[i].trim() === '...') {
      end = i
      break
    }
  }
  if (end === -1) return { meta: {}, body: text }
  const meta: Record<string, string | string[]> = {}
  let listKey: string | null = null
  for (let i = 1; i < end; i += 1) {
    const line = lines[i]
    const listItem = /^\s*-\s+(.*)$/.exec(line)
    if (listItem && listKey) {
      const existing = meta[listKey]
      const list = Array.isArray(existing) ? existing : []
      list.push(listItem[1].trim().replace(/^['"]|['"]$/g, ''))
      meta[listKey] = list
      continue
    }
    const pair = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line)
    if (!pair) {
      listKey = null
      continue
    }
    const key = pair[1].toLowerCase()
    const value = pair[2].trim()
    if (value === '') {
      meta[key] = []
      listKey = key
    } else {
      meta[key] = value.replace(/^['"]|['"]$/g, '')
      listKey = null
    }
  }
  return { meta, body: lines.slice(end + 1).join('\n').replace(/^\n+/, '') }
}

const metaString = (meta: Record<string, string | string[]>, keys: string[]): string => {
  for (const key of keys) {
    const value = meta[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (Array.isArray(value) && value.length > 0) return value.join(', ')
  }
  return ''
}

const splitTags = (value: string): string[] =>
  value
    .replace(/^\[|\]$/g, '')
    .split(/[,;|]/)
    .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
    .filter((tag) => tag.length > 0 && tag.length <= 28)

const inlineTags = (body: string): string[] => {
  const found: string[] = []
  const regex = /(^|\s)#([\p{L}\p{N}_-]{1,28})/gu
  let match: RegExpExecArray | null
  while ((match = regex.exec(body)) !== null) {
    const tag = match[2].toLowerCase()
    if (!found.includes(tag)) found.push(tag)
  }
  return found
}

const parseDateValue = (value: string): string | null => {
  const trimmed = value.trim()
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(trimmed)
  if (iso) {
    const month = Number(iso[2])
    const day = Number(iso[3])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${iso[1]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }
  const parsed = new Date(trimmed)
  if (!Number.isNaN(parsed.getTime()) && trimmed.length >= 6) return toKey(parsed)
  return null
}

const parseTimestamp = (value: string, fallback: number): number => {
  if (!value) return fallback
  const numeric = Number(value)
  if (Number.isFinite(numeric) && numeric > 100_000_000_000) return numeric
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? fallback : parsed
}

type NoteDraft = Omit<Note, 'id'>

const parseMarkdownNote = (filename: string, raw: string, now: number): NoteDraft => {
  const { meta, body: fmBody } = splitFrontmatter(raw)
  let body = fmBody
  let title = metaString(meta, ['title', 'name'])
  const lines = body.split('\n')
  const firstContentIndex = lines.findIndex((line) => line.trim().length > 0)
  if (firstContentIndex >= 0) {
    const h1 = /^#\s+(.+?)\s*#*\s*$/.exec(lines[firstContentIndex])
    if (h1) {
      if (!title) title = h1[1].trim()
      if (title === h1[1].trim()) {
        lines.splice(firstContentIndex, 1)
        body = lines.join('\n').replace(/^\n+/, '')
      }
    }
  }
  if (!title) {
    title = filename
      .replace(/\.(md|markdown|txt)$/i, '')
      .replace(/^\d{3}-/, '')
      .replace(/[-_]+/g, ' ')
      .trim()
  }
  title = (title || 'Untitled').slice(0, 160)
  const tagSource = meta.tags ?? meta.tag ?? meta.labels ?? meta.categories ?? meta.category
  const metaTags =
    typeof tagSource === 'string'
      ? splitTags(tagSource)
      : Array.isArray(tagSource)
        ? tagSource.flatMap((tag) => splitTags(tag))
        : []
  const tags = Array.from(new Set([...metaTags, ...inlineTags(body)])).slice(0, 8)
  const date = parseDateValue(metaString(meta, ['date', 'created', 'created_at', 'updated', 'updated_at'])) ?? todayKey()
  const pinnedRaw = String(meta.pinned ?? '').toLowerCase()
  const createdAt = parseTimestamp(metaString(meta, ['created', 'created_at', 'date']), now)
  const updatedAt = parseTimestamp(metaString(meta, ['updated', 'updated_at', 'modified']), Math.max(now, createdAt))
  return {
    title,
    body: body.trimEnd(),
    tags,
    pinned: pinnedRaw === 'true' || pinnedRaw === 'yes' || pinnedRaw === '1',
    date,
    createdAt,
    updatedAt,
  }
}

/* -------------------------------- CSV import ------------------------------- */

const normalizeHeader = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_\s]+/g, ' ')
    .trim()

const detectDelimiter = (firstLine: string): string => {
  const candidates = [',', ';', '\t']
  let best = ','
  let bestCount = 0
  candidates.forEach((candidate) => {
    let count = 0
    let inQuotes = false
    for (const char of firstLine) {
      if (char === '"') inQuotes = !inQuotes
      else if (char === candidate && !inQuotes) count += 1
    }
    if (count > bestCount) {
      best = candidate
      bestCount = count
    }
  })
  return best
}

export const parseCsv = (raw: string): string[][] => {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const firstLine = text.split('\n', 1)[0] ?? ''
  const delimiter = detectDelimiter(firstLine)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      cell = ''
      if (row.some((value) => value.trim().length > 0)) rows.push(row)
      row = []
    } else {
      cell += char
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    if (row.some((value) => value.trim().length > 0)) rows.push(row)
  }
  return rows
}

const findColumn = (headers: string[], candidates: string[]): number => {
  for (const candidate of candidates) {
    const index = headers.indexOf(candidate)
    if (index >= 0) return index
  }
  for (let i = 0; i < headers.length; i += 1) {
    if (candidates.some((candidate) => headers[i].startsWith(`${candidate} `) || headers[i].endsWith(` ${candidate}`))) {
      return i
    }
  }
  return -1
}

const parseDue = (raw: string): { due: string | null; time: string | null } => {
  const value = raw.trim()
  if (!value) return { due: null, time: null }
  const match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/.exec(value)
  if (match) {
    const month = Number(match[2])
    const day = Number(match[3])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const due = `${match[1]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const time = match[4] !== undefined ? `${String(Number(match[4])).padStart(2, '0')}:${match[5]}` : null
      return { due, time }
    }
  }
  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime()) && value.length >= 6) {
    const hasTime = /\d{1,2}:\d{2}/.test(value)
    return {
      due: toKey(parsed),
      time: hasTime ? `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}` : null,
    }
  }
  return { due: null, time: null }
}

const mapPriority = (raw: string): 'high' | 'med' | 'low' => {
  const value = raw.trim().toLowerCase()
  if (!value) return 'low'
  const pMatch = /^p\s*([1-4])$/.exec(value)
  if (pMatch) return pMatch[1] === '1' ? 'high' : pMatch[1] === '2' ? 'med' : 'low'
  const numeric = Number(value)
  if (Number.isFinite(numeric) && /^\d+$/.test(value)) {
    if (numeric >= 3) return 'high'
    if (numeric === 2) return 'med'
    return 'low'
  }
  if (/(urgent|high|alta|alto|haute|haut|hoch|hohe|critic|critical|prioritar)/.test(value)) return 'high'
  if (/(med|medium|moyen|moyenne|mittel|normal|media)/.test(value)) return 'med'
  return 'low'
}

const DONE_WORDS = new Set([
  'true',
  'yes',
  'y',
  '1',
  'x',
  'done',
  'completed',
  'complete',
  'closed',
  'finished',
  'completato',
  'fatto',
  'hecho',
  'completado',
  'terminado',
  'fait',
  'termine',
  'erledigt',
  'abgeschlossen',
  'concluido',
  'sim',
])

const mapDone = (raw: string, statusHeader: boolean): boolean => {
  const value = raw.trim().toLowerCase()
  if (!value) return false
  if (statusHeader && value === '2') return true
  return DONE_WORDS.has(value)
}

type TaskDraft = Omit<Task, 'id'>

const parseCsvTasks = (raw: string, startOrder: number, now: number, locale: Locale): TaskDraft[] => {
  const rows = parseCsv(raw)
  if (rows.length === 0) throw new Error(translate(locale, 'interop.error.csvHeader'))
  const headers = rows[0].map(normalizeHeader)
  const titleIdx = findColumn(headers, [
    'content',
    'title',
    'name',
    'task',
    'task name',
    'summary',
    'subject',
    'item',
    'todo',
    'to do',
    'activity',
    'tarea',
    'tache',
    'aufgabe',
    'tarefa',
    'cosa',
  ])
  if (titleIdx < 0) throw new Error(translate(locale, 'interop.error.csvHeader'))
  const notesIdx = findColumn(headers, [
    'description',
    'notes',
    'note',
    'details',
    'body',
    'comment',
    'comments',
    'descrizione',
    'notas',
    'descripcion',
    'descricao',
    'beschreibung',
  ])
  const dueIdx = findColumn(headers, [
    'due date',
    'due',
    'deadline',
    'date',
    'start date',
    'data',
    'fecha',
    'echeance',
    'falligkeitsdatum',
    'vencimiento',
    'data de vencimento',
    'prazo',
  ])
  const priorityIdx = findColumn(headers, [
    'priority',
    'priorita',
    'prioridad',
    'priorite',
    'prioritat',
    'prioridade',
    'p1',
  ])
  const doneIdx = findColumn(headers, [
    'completed',
    'status',
    'done',
    'checked',
    'complete',
    'closed',
    'finished',
    'state',
    'completato',
    'stato',
    'hecho',
    'estado',
    'fait',
    'statut',
    'erledigt',
    'concluido',
  ])
  const tagsIdx = findColumn(headers, [
    'tags',
    'tag',
    'labels',
    'label',
    'list',
    'project',
    'section',
    'category',
    'categories',
    'etichette',
    'etiquetas',
    'projet',
    'projekt',
    'lista',
    'categoria',
  ])
  const statusHeader = doneIdx >= 0 && headers[doneIdx].includes('status')

  const drafts: TaskDraft[] = []
  rows.slice(1).forEach((row) => {
    const cell = (index: number): string => (index >= 0 ? (row[index] ?? '').trim() : '')
    const title = cell(titleIdx).replace(/\s+/g, ' ').slice(0, 240)
    if (!title) return
    const { due, time } = parseDue(cell(dueIdx))
    const done = mapDone(cell(doneIdx), statusHeader)
    const tags = Array.from(new Set(splitTags(cell(tagsIdx).replace(/\//g, ',')))).slice(0, 5)
    drafts.push({
      title,
      notes: cell(notesIdx),
      done,
      priority: mapPriority(cell(priorityIdx)),
      tags,
      due,
      time,
      recurrence: null,
      parentId: null,
      order: startOrder + drafts.length,
      createdAt: now,
      completedAt: done ? now : null,
      focusMinutes: 0,
      focusSessions: 0,
    })
  })
  return drafts
}

/* --------------------------------- Import --------------------------------- */

export interface ImportSummary {
  notes: number
  tasks: number
  skipped: number
}

const MAX_FILE_BYTES = 25 * 1024 * 1024
const MAX_UNZIPPED_BYTES = 40 * 1024 * 1024
const MAX_ENTRIES = 4000

export async function importFiles(files: File[], locale: Locale): Promise<ImportSummary> {
  if (files.length === 0) throw new Error(translate(locale, 'interop.error.empty'))
  const noteDrafts: NoteDraft[] = []
  const taskDrafts: TaskDraft[] = []
  const now = Date.now()
  const existingTasks = await db.tasks.toArray()
  let nextOrder = existingTasks.reduce((max, task) => Math.max(max, task.order), -1) + 1

  const collectMarkdown = (name: string, raw: string): void => {
    const draft = parseMarkdownNote(name, raw, now)
    if (!draft.title && !draft.body) return
    noteDrafts.push(draft)
  }

  const collectCsv = (raw: string): void => {
    const drafts = parseCsvTasks(raw, nextOrder, now, locale)
    taskDrafts.push(...drafts)
    nextOrder += drafts.length
  }

  for (const file of files) {
    if (file.size > MAX_FILE_BYTES) throw new Error(translate(locale, 'interop.error.tooLarge'))
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (ext === 'zip') {
      let entries: Record<string, Uint8Array>
      try {
        entries = unzipSync(new Uint8Array(await file.arrayBuffer()))
      } catch {
        throw new Error(translate(locale, 'interop.error.zip'))
      }
      const names = Object.keys(entries)
      if (names.length > MAX_ENTRIES) throw new Error(translate(locale, 'interop.error.tooLarge'))
      let total = 0
      names.forEach((name) => {
        if (name.endsWith('/')) return
        if (name.includes('__MACOSX') || /(^|\/)\./.test(name)) return
        total += entries[name].length
        if (total > MAX_UNZIPPED_BYTES) throw new Error(translate(locale, 'interop.error.tooLarge'))
        const entryExt = name.split('.').pop()?.toLowerCase() ?? ''
        if (['md', 'markdown', 'txt'].includes(entryExt)) {
          collectMarkdown(name.split('/').pop() ?? name, strFromU8(entries[name]))
        } else if (entryExt === 'csv') {
          try {
            collectCsv(strFromU8(entries[name]))
          } catch {
            /* ignore unrelated CSV files inside archives */
          }
        }
      })
    } else if (['md', 'markdown', 'txt'].includes(ext)) {
      collectMarkdown(file.name, await file.text())
    } else if (ext === 'csv') {
      collectCsv(await file.text())
    } else {
      throw new Error(translate(locale, 'interop.error.unsupported', { name: file.name }))
    }
  }

  if (noteDrafts.length === 0 && taskDrafts.length === 0) {
    throw new Error(translate(locale, 'interop.error.empty'))
  }

  const existingNotes = await db.notes.toArray()
  const noteKeys = new Set(existingNotes.map((note) => `${note.title}\u0000${note.body}`))
  const uniqueNotes: NoteDraft[] = []
  let skipped = 0
  noteDrafts.forEach((draft) => {
    const key = `${draft.title}\u0000${draft.body}`
    if (noteKeys.has(key)) {
      skipped += 1
      return
    }
    noteKeys.add(key)
    uniqueNotes.push(draft)
  })

  const taskKeys = new Set(existingTasks.map((task) => `${task.title.toLowerCase()}\u0000${task.due ?? ''}`))
  const uniqueTasks: TaskDraft[] = []
  taskDrafts.forEach((draft) => {
    const key = `${draft.title.toLowerCase()}\u0000${draft.due ?? ''}`
    if (taskKeys.has(key)) {
      skipped += 1
      return
    }
    taskKeys.add(key)
    uniqueTasks.push(draft)
  })

  if (uniqueNotes.length > 0) await db.notes.bulkAdd(uniqueNotes as Note[])
  if (uniqueTasks.length > 0) await db.tasks.bulkAdd(uniqueTasks as Task[])

  return { notes: uniqueNotes.length, tasks: uniqueTasks.length, skipped }
}

export function downloadMarkdownZip(input: ExportInput): { blob: Blob; filename: string } {
  return buildMarkdownZip(input)
}

export function downloadIcs(tasks: Task[]): { blob: Blob; filename: string } {
  return buildIcs(tasks)
}

void fromKey
