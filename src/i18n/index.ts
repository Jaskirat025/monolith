import { en, type MessageKey, type PluralBase } from './messages/en'
import { it } from './messages/it'
import { es } from './messages/es'
import { fr } from './messages/fr'
import { de } from './messages/de'
import { pt } from './messages/pt'
import type { Locale } from './locales'

const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, it, es, fr, de, pt }

export type { Locale, MessageKey, PluralBase }
export {
  LOCALES,
  LOCALE_NAMES,
  normalizeLocale,
  detectLocale,
  readLocale,
  writeLocale,
} from './locales'

export type TranslateVars = Record<string, string | number>
export type TFunction = (key: MessageKey, vars?: TranslateVars) => string
export type TPFunction = (base: PluralBase, count: number, vars?: TranslateVars) => string

const interpolate = (template: string, vars?: TranslateVars): string => {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

export const translate = (locale: Locale, key: MessageKey, vars?: TranslateVars): string =>
  interpolate(MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key, vars)

export const plural = (
  locale: Locale,
  base: PluralBase,
  count: number,
  vars?: TranslateVars,
): string => {
  // French treats zero as singular; the other supported locales use "one" only for 1.
  const singular = count === 1 || (locale === 'fr' && count === 0)
  const key = `${base}.${singular ? 'one' : 'other'}` as MessageKey
  return translate(locale, key, { count, ...vars })
}

export const createTranslator = (locale: Locale): { t: TFunction; tp: TPFunction } => ({
  t: (key, vars) => translate(locale, key, vars),
  tp: (base, count, vars) => plural(locale, base, count, vars),
})

/** Replaces `backtick` spans with a render-friendly split. */
export const splitInlineCode = (text: string): string[] => text.split('`')
