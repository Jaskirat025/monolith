export const isDemoMode = (): boolean => {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  if (params.has('demo')) return true
  return /\/demo\/?$/.test(window.location.pathname)
}

export const STORAGE_PREFIX = isDemoMode() ? 'monolith.demo.' : 'monolith.'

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

export const urlLocaleParam = (): string | null => {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get('lang')
}
