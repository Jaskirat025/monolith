/**
 * Public demo mode.
 *
 * Enabled by `?demo=1` or a `/demo` path. The demo runs against a separate
 * IndexedDB database and a prefixed localStorage namespace, so it can never
 * leak onboarding state or data into the real, clean MONOLITH instance.
 */
export const isDemoMode = (): boolean => {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  if (params.has('demo')) return true
  return /\/demo\/?$/.test(window.location.pathname)
}

/** localStorage namespace: real app keeps `monolith.*`, demo uses `monolith.demo.*`. */
export const STORAGE_PREFIX = isDemoMode() ? 'monolith.demo.' : 'monolith.'

/** URL of the clean, non-demo app (used by the demo banner CTA). */
export const demoCleanUrl = (): string => {
  if (typeof window === 'undefined') return '/'
  const url = new URL(window.location.href)
  ;['demo', 'action', 'min', 'monolith', 'wrapped'].forEach((key) => url.searchParams.delete(key))
  if (/\/demo\/?$/.test(url.pathname)) {
    url.pathname = url.pathname.replace(/\/demo\/?$/, '/') || '/'
  }
  url.hash = ''
  return `${url.pathname}${url.search}`
}

/** Reads the `lang` query parameter (used for shareable localized demos). */
export const urlLocaleParam = (): string | null => {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get('lang')
}
