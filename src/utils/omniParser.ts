import type { HabitType, Priority } from '../db/database'
import { translate, type Locale } from '../i18n'
import { unitLabel } from '../i18n/units'
import { addDays, toKey } from './date'

export type OmniKind = 'task' | 'note' | 'habit' | 'focus'

export interface TokenPill {
  kind: 'mode' | 'priority' | 'tag' | 'date' | 'time' | 'repeat' | 'habit'
  label: string
}

export interface ParsedHabitDraft {
  type: HabitType
  target: number
  unit: string
  step: number
}

export interface ParsedOmni {
  kind: OmniKind
  title: string
  priority: Priority
  tags: string[]
  date: string | null
  time: string | null
  recurrence: 'daily' | 'weekdays' | null
  habit: ParsedHabitDraft | null
  focusMinutes: number
  tokens: TokenPill[]
}

interface UnitAlias {
  unit: string
  factor: number
  numeric: boolean
}

interface LocaleWords {
  modes: { note: string[]; habit: string[]; focus: string[] }
  priority: Record<Priority, string[]>
  daily: string[]
  weekdays: string[]
  today: string[]
  tomorrow: string[]
  units: Record<string, UnitAlias>
  focusSuffix: string[]
}

const BASE_UNITS: Record<string, UnitAlias> = {
  glass: { unit: 'glasses', factor: 1, numeric: true },
  glasses: { unit: 'glasses', factor: 1, numeric: true },
  page: { unit: 'pages', factor: 1, numeric: true },
  pages: { unit: 'pages', factor: 1, numeric: true },
  rep: { unit: 'reps', factor: 1, numeric: true },
  reps: { unit: 'reps', factor: 1, numeric: true },
  km: { unit: 'km', factor: 1, numeric: true },
  mi: { unit: 'mi', factor: 1, numeric: true },
  liter: { unit: 'L', factor: 1, numeric: true },
  liters: { unit: 'L', factor: 1, numeric: true },
  litre: { unit: 'L', factor: 1, numeric: true },
  litres: { unit: 'L', factor: 1, numeric: true },
  l: { unit: 'L', factor: 1, numeric: true },
  m: { unit: 'min', factor: 1, numeric: false },
  min: { unit: 'min', factor: 1, numeric: false },
  mins: { unit: 'min', factor: 1, numeric: false },
  minute: { unit: 'min', factor: 1, numeric: false },
  minutes: { unit: 'min', factor: 1, numeric: false },
  h: { unit: 'min', factor: 60, numeric: false },
  hr: { unit: 'min', factor: 60, numeric: false },
  hrs: { unit: 'min', factor: 60, numeric: false },
  hour: { unit: 'min', factor: 60, numeric: false },
  hours: { unit: 'min', factor: 60, numeric: false },
}

const BASE_WORDS: LocaleWords = {
  modes: { note: ['n', 'note'], habit: ['h', 'habit'], focus: ['f', 'focus'] },
  priority: { high: ['high', 'h'], med: ['med', 'medium', 'm'], low: ['low', 'l'] },
  daily: ['every day', 'daily'],
  weekdays: ['weekdays', 'every weekday'],
  today: ['today', 'tonight'],
  tomorrow: ['tomorrow'],
  units: {},
  focusSuffix: ['m', 'min', 'mins', 'minute', 'minutes'],
}

const LOCALIZED: Record<Locale, LocaleWords> = {
  en: BASE_WORDS,
  it: {
    modes: { note: ['nota', 'not'], habit: ['abitudine', 'ab'], focus: ['fuoco', 'concentrazione'] },
    priority: { high: ['alta', 'alto'], med: ['media', 'medio'], low: ['bassa', 'basso'] },
    daily: ['ogni giorno', 'giornaliero', 'giornaliera', 'quotidianamente'],
    weekdays: ['giorni feriali', 'feriali', 'ogni giorno feriale'],
    today: ['oggi', 'stasera'],
    tomorrow: ['domani'],
    units: {
      bicchiere: { unit: 'glasses', factor: 1, numeric: true },
      bicchieri: { unit: 'glasses', factor: 1, numeric: true },
      pagina: { unit: 'pages', factor: 1, numeric: true },
      pagine: { unit: 'pages', factor: 1, numeric: true },
      ripetizione: { unit: 'reps', factor: 1, numeric: true },
      ripetizioni: { unit: 'reps', factor: 1, numeric: true },
      litro: { unit: 'L', factor: 1, numeric: true },
      litri: { unit: 'L', factor: 1, numeric: true },
      minuto: { unit: 'min', factor: 1, numeric: false },
      minuti: { unit: 'min', factor: 1, numeric: false },
      ora: { unit: 'min', factor: 60, numeric: false },
      ore: { unit: 'min', factor: 60, numeric: false },
    },
    focusSuffix: ['minuto', 'minuti'],
  },
  es: {
    modes: { note: ['nota', 'not'], habit: ['habito', 'hábito', 'hab'], focus: ['enfoque', 'foco', 'concentracion', 'concentración'] },
    priority: { high: ['alta', 'alto'], med: ['media', 'medio'], low: ['baja', 'bajo'] },
    daily: ['cada dia', 'cada día', 'todos los dias', 'todos los días', 'diario', 'diariamente'],
    weekdays: ['entre semana', 'dias laborables', 'días laborables', 'laborables', 'de lunes a viernes'],
    today: ['hoy', 'esta noche'],
    tomorrow: ['manana', 'mañana'],
    units: {
      vaso: { unit: 'glasses', factor: 1, numeric: true },
      vasos: { unit: 'glasses', factor: 1, numeric: true },
      pagina: { unit: 'pages', factor: 1, numeric: true },
      paginas: { unit: 'pages', factor: 1, numeric: true },
      páginas: { unit: 'pages', factor: 1, numeric: true },
      repeticion: { unit: 'reps', factor: 1, numeric: true },
      repetición: { unit: 'reps', factor: 1, numeric: true },
      repeticiones: { unit: 'reps', factor: 1, numeric: true },
      litro: { unit: 'L', factor: 1, numeric: true },
      litros: { unit: 'L', factor: 1, numeric: true },
      minuto: { unit: 'min', factor: 1, numeric: false },
      minutos: { unit: 'min', factor: 1, numeric: false },
      hora: { unit: 'min', factor: 60, numeric: false },
      horas: { unit: 'min', factor: 60, numeric: false },
    },
    focusSuffix: ['minuto', 'minutos'],
  },
  fr: {
    modes: { note: ['nota'], habit: ['habitude', 'hab'], focus: ['concentration'] },
    priority: { high: ['haute', 'haut', 'élevée', 'elevee'], med: ['moyenne', 'moyen'], low: ['basse', 'bas'] },
    daily: ['chaque jour', 'tous les jours', 'quotidien', 'quotidiennement'],
    weekdays: ['jours de semaine', 'jours ouvrés', 'jours ouvres', 'en semaine', 'du lundi au vendredi'],
    today: ["aujourd'hui", 'aujourd’hui', 'ce soir'],
    tomorrow: ['demain'],
    units: {
      verre: { unit: 'glasses', factor: 1, numeric: true },
      verres: { unit: 'glasses', factor: 1, numeric: true },
      page: { unit: 'pages', factor: 1, numeric: true },
      pages: { unit: 'pages', factor: 1, numeric: true },
      repetition: { unit: 'reps', factor: 1, numeric: true },
      répétition: { unit: 'reps', factor: 1, numeric: true },
      répétitions: { unit: 'reps', factor: 1, numeric: true },
      repetitions: { unit: 'reps', factor: 1, numeric: true },
      litre: { unit: 'L', factor: 1, numeric: true },
      litres: { unit: 'L', factor: 1, numeric: true },
      minute: { unit: 'min', factor: 1, numeric: false },
      minutes: { unit: 'min', factor: 1, numeric: false },
      heure: { unit: 'min', factor: 60, numeric: false },
      heures: { unit: 'min', factor: 60, numeric: false },
    },
    focusSuffix: ['minute', 'minutes'],
  },
  de: {
    modes: { note: ['notiz'], habit: ['gewohnheit', 'gew'], focus: ['fokus'] },
    priority: { high: ['hoch', 'hohe', 'hoher'], med: ['mittel', 'mittlere'], low: ['niedrig', 'niedrige', 'gering', 'geringe', 'n'] },
    daily: ['jeden tag', 'taglich', 'täglich', 'taeglich'],
    weekdays: ['werktags', 'wochentags', 'unter der woche', 'montag bis freitag'],
    today: ['heute', 'heute abend'],
    tomorrow: ['morgen'],
    units: {
      glas: { unit: 'glasses', factor: 1, numeric: true },
      glaser: { unit: 'glasses', factor: 1, numeric: true },
      gläser: { unit: 'glasses', factor: 1, numeric: true },
      glaeser: { unit: 'glasses', factor: 1, numeric: true },
      seite: { unit: 'pages', factor: 1, numeric: true },
      seiten: { unit: 'pages', factor: 1, numeric: true },
      wiederholung: { unit: 'reps', factor: 1, numeric: true },
      wiederholungen: { unit: 'reps', factor: 1, numeric: true },
      liter: { unit: 'L', factor: 1, numeric: true },
      minute: { unit: 'min', factor: 1, numeric: false },
      minuten: { unit: 'min', factor: 1, numeric: false },
      stunde: { unit: 'min', factor: 60, numeric: false },
      stunden: { unit: 'min', factor: 60, numeric: false },
    },
    focusSuffix: ['minute', 'minuten'],
  },
  pt: {
    modes: { note: ['nota', 'not'], habit: ['habito', 'hábito', 'hab'], focus: ['foco', 'concentracao', 'concentração'] },
    priority: { high: ['alta', 'alto'], med: ['media', 'média', 'medio', 'médio'], low: ['baixa', 'baixo'] },
    daily: ['todos os dias', 'todo dia', 'diariamente', 'diario', 'diário'],
    weekdays: ['dias uteis', 'dias úteis', 'em dias uteis', 'em dias úteis', 'de segunda a sexta', 'durante a semana'],
    today: ['hoje', 'esta noite', 'hoje a noite', 'hoje à noite'],
    tomorrow: ['amanha', 'amanhã'],
    units: {
      copo: { unit: 'glasses', factor: 1, numeric: true },
      copos: { unit: 'glasses', factor: 1, numeric: true },
      pagina: { unit: 'pages', factor: 1, numeric: true },
      página: { unit: 'pages', factor: 1, numeric: true },
      paginas: { unit: 'pages', factor: 1, numeric: true },
      páginas: { unit: 'pages', factor: 1, numeric: true },
      repeticao: { unit: 'reps', factor: 1, numeric: true },
      repetição: { unit: 'reps', factor: 1, numeric: true },
      repeticoes: { unit: 'reps', factor: 1, numeric: true },
      repetições: { unit: 'reps', factor: 1, numeric: true },
      litro: { unit: 'L', factor: 1, numeric: true },
      litros: { unit: 'L', factor: 1, numeric: true },
      minuto: { unit: 'min', factor: 1, numeric: false },
      minutos: { unit: 'min', factor: 1, numeric: false },
      hora: { unit: 'min', factor: 60, numeric: false },
      horas: { unit: 'min', factor: 60, numeric: false },
    },
    focusSuffix: ['minuto', 'minutos'],
  },
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const alternation = (phrases: string[]): string =>
  Array.from(new Set(phrases.map((phrase) => phrase.toLocaleLowerCase())))
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|')

const mergeWords = (locale: Locale): LocaleWords => {
  const local = LOCALIZED[locale]
  return {
    modes: {
      note: [...new Set([...BASE_WORDS.modes.note, ...local.modes.note])],
      habit: [...new Set([...BASE_WORDS.modes.habit, ...local.modes.habit])],
      focus: [...new Set([...BASE_WORDS.modes.focus, ...local.modes.focus])],
    },
    priority: {
      high: [...new Set([...BASE_WORDS.priority.high, ...local.priority.high])],
      med: [...new Set([...BASE_WORDS.priority.med, ...local.priority.med])],
      low: [...new Set([...BASE_WORDS.priority.low, ...local.priority.low])],
    },
    daily: [...new Set([...BASE_WORDS.daily, ...local.daily])],
    weekdays: [...new Set([...BASE_WORDS.weekdays, ...local.weekdays])],
    today: [...new Set([...BASE_WORDS.today, ...local.today])],
    tomorrow: [...new Set([...BASE_WORDS.tomorrow, ...local.tomorrow])],
    units: { ...local.units },
    focusSuffix: [...new Set([...BASE_WORDS.focusSuffix, ...local.focusSuffix])],
  }
}

const UNIT_ALIASES = (locale: Locale): Record<string, UnitAlias> => {
  const merged: Record<string, UnitAlias> = { ...BASE_UNITS }
  Object.entries(LOCALIZED[locale].units).forEach(([word, alias]) => {
    merged[word.toLocaleLowerCase()] = alias
  })
  return merged
}

const clean = (value: string): string =>
  value
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/^[\s,;:.!?\-–—]+|[\s,;:\-–—]+$/g, '')
    .trim()

const consumePhrases = (
  source: string,
  phrases: string[],
  onMatch: () => void,
): string => {
  if (!phrases.length) return source
  const regex = new RegExp(`(^|\\s)(?:${alternation(phrases)})(?=\\s|$|[.,;!?])`, 'iu')
  return source.replace(regex, (_match, lead: string) => {
    onMatch()
    return lead
  })
}

const extractMode = (
  raw: string,
  locale: Locale,
): { kind: OmniKind; rest: string } => {
  const words = mergeWords(locale).modes
  const entries: Array<{ word: string; kind: OmniKind }> = [
    ...words.note.map((word) => ({ word, kind: 'note' as OmniKind })),
    ...words.habit.map((word) => ({ word, kind: 'habit' as OmniKind })),
    ...words.focus.map((word) => ({ word, kind: 'focus' as OmniKind })),
  ]
  const lookup = new Map(entries.map((entry) => [entry.word.toLocaleLowerCase(), entry.kind]))
  const regex = new RegExp(
    `^\\/(${alternation(entries.map((entry) => entry.word))})(?=\\s|$)\\s*`,
    'iu',
  )
  const match = regex.exec(raw)
  if (!match) return { kind: 'task', rest: raw }
  return {
    kind: lookup.get(match[1].toLocaleLowerCase()) ?? 'task',
    rest: raw.slice(match[0].length),
  }
}

/**
 * Parses the omni-bar syntax into a task, note, habit or focus draft.
 * Canonical English tokens work in every language, alongside localized aliases.
 * Everything is resolved in the user's local time zone.
 */
export function parseOmni(
  rawInput: string,
  now: Date = new Date(),
  locale: Locale = 'en',
): ParsedOmni {
  const raw = rawInput.trim().replace(/[ \t]+/g, ' ')
  const words = mergeWords(locale)
  const { kind, rest } = extractMode(raw, locale)
  const tokens: TokenPill[] = []
  const tags: string[] = []
  let priority: Priority = 'low'
  let hasPriority = false
  let date: string | null = null
  let time: string | null = null
  let recurrence: 'daily' | 'weekdays' | null = null
  let habit: ParsedHabitDraft | null = null
  let focusMinutes = 25
  let text = rest

  if (kind !== 'task') {
    tokens.push({
      kind: 'mode',
      label:
        kind === 'note'
          ? translate(locale, 'omni.mode.note')
          : kind === 'habit'
            ? translate(locale, 'omni.mode.habit')
            : translate(locale, 'omni.mode.focus'),
    })
  }

  text = text.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (_match, _space, tag: string) => {
    const normalized = tag.toLowerCase()
    if (!tags.includes(normalized)) tags.push(normalized)
    return ' '
  })

  const priorityLookup = new Map<string, Priority>()
  ;(['high', 'med', 'low'] as Priority[]).forEach((level) => {
    words.priority[level].forEach((word) =>
      priorityLookup.set(word.toLocaleLowerCase(), level),
    )
  })
  const priorityRegex = new RegExp(
    `(^|\\s)!(${alternation(Array.from(priorityLookup.keys()))})(?=\\s|$|[.,;!?])`,
    'iu',
  )
  text = text.replace(priorityRegex, (_match, lead: string, word: string) => {
    const next = priorityLookup.get(word.toLocaleLowerCase())
    if (next) {
      priority = next
      hasPriority = true
    }
    return lead
  })

  text = text.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/, (_match, hh: string, mm: string) => {
    time = `${hh.padStart(2, '0')}:${mm}`
    return ' '
  })

  text = consumePhrases(text, words.daily, () => {
    recurrence = 'daily'
  })

  text = consumePhrases(text, words.weekdays, () => {
    recurrence = 'weekdays'
  })

  text = consumePhrases(text, words.tomorrow, () => {
    date = toKey(addDays(now, 1))
  })

  text = consumePhrases(text, words.today, () => {
    date = toKey(now)
  })

  if (kind === 'habit') {
    const aliases = UNIT_ALIASES(locale)
    const unitRegex = new RegExp(
      `(\\d+(?:[.,]\\d+)?)\\s*(${alternation(Object.keys(aliases))})(?=\\s|$|[.,;!?])`,
      'iu',
    )
    const match = unitRegex.exec(text)
    if (match) {
      const amount = Number.parseFloat(match[1].replace(',', '.'))
      const alias = aliases[match[2].toLocaleLowerCase()]
      if (alias && Number.isFinite(amount) && amount > 0) {
        const value = amount * alias.factor
        habit = {
          type: alias.numeric ? 'numeric' : 'timed',
          target: Math.round(value * 10) / 10,
          unit: alias.unit,
          step: alias.unit === 'km' || alias.unit === 'mi' ? 0.5 : 1,
        }
        text = text.replace(match[0], ' ')
      }
    }
  }

  if (kind === 'focus') {
    const minutesRegex = new RegExp(
      `(\\d+)(?:\\s*(?:${alternation(words.focusSuffix)}))?(?=\\s|$|[.,;!?])`,
      'iu',
    )
    const minutes = minutesRegex.exec(text)
    if (minutes) {
      const value = Number.parseInt(minutes[1], 10)
      if (value > 0 && value <= 240) {
        focusMinutes = value
        text = text.replace(minutes[0], ' ')
      }
    }
  }

  const title = clean(text)

  if (hasPriority) {
    tokens.push({
      kind: 'priority',
      label: translate(locale, `priority.${priority}`),
    })
  }
  tags.forEach((tag) => tokens.push({ kind: 'tag', label: `#${tag}` }))
  if (recurrence) {
    tokens.push({
      kind: 'repeat',
      label: translate(locale, recurrence === 'daily' ? 'omni.repeat.daily' : 'omni.repeat.weekdays'),
    })
  }
  if (date) {
    const isTomorrow = date === toKey(addDays(now, 1))
    tokens.push({
      kind: 'date',
      label: isTomorrow
        ? translate(locale, 'common.tomorrow')
        : date === toKey(now)
          ? translate(locale, 'common.today')
          : translate(locale, 'omni.scheduled'),
    })
  }
  if (time) tokens.push({ kind: 'time', label: time })
  if (habit) {
    tokens.push({
      kind: 'habit',
      label:
        habit.type === 'timed'
          ? `${habit.target} ${unitLabel('min', locale)}`
          : `${habit.target} ${unitLabel(habit.unit, locale)}`,
    })
  }
  if (kind === 'focus') {
    tokens.push({
      kind: 'mode',
      label: translate(locale, 'omni.focusSession', { minutes: focusMinutes }),
    })
  }

  if (time && !date) date = toKey(now)

  return {
    kind,
    title,
    priority,
    tags,
    date,
    time,
    recurrence,
    habit,
    focusMinutes,
    tokens,
  }
}

/** Default priority when the user did not type one. */
export const defaultPriority = (parsed: ParsedOmni): Priority =>
  parsed.tokens.some((t) => t.kind === 'priority') ? parsed.priority : 'med'
