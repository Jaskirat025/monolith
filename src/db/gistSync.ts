import { createSnapshot, parseBackup, snapshotToJSON, type BackupPayload } from './backup'
import { STORAGE_KEYS, readString, writeString } from '../utils/storage'
import { translate, type Locale } from '../i18n'

/**
 * Zero-server sync: the whole database lives in one private GitHub Gist.
 * The token is kept in localStorage only and never leaves the device
 * except in the request to api.github.com.
 */

const API = 'https://api.github.com'
const FILE_NAME = 'monolith-backup.json'

export interface GistCredentials {
  token: string
  gistId: string
}

export interface SyncResult {
  gistId: string
  url: string
  syncedAt: string
}

export const readGistCredentials = (): GistCredentials => ({
  token: readString(STORAGE_KEYS.gistToken),
  gistId: readString(STORAGE_KEYS.gistId),
})

export const saveGistCredentials = (credentials: GistCredentials): void => {
  writeString(STORAGE_KEYS.gistToken, credentials.token.trim())
  writeString(STORAGE_KEYS.gistId, credentials.gistId.trim())
}

export const lastSyncLabel = (): string => readString(STORAGE_KEYS.gistSyncedAt)

const headers = (token: string): HeadersInit => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json',
})

const errorFor = async (response: Response, locale: Locale): Promise<Error> => {
  if (response.status === 401) return new Error(translate(locale, 'gist.error.unauthorized'))
  if (response.status === 403) return new Error(translate(locale, 'gist.error.rateLimit'))
  if (response.status === 404) return new Error(translate(locale, 'gist.error.notFound'))
  const detail = await response.text().catch(() => '')
  return new Error(
    translate(locale, 'gist.error.generic', {
      status: response.status,
      detail: detail.slice(0, 120),
    }),
  )
}

interface GistResponse {
  id: string
  html_url: string
  files: Record<string, { content?: string; truncated?: boolean; raw_url?: string }>
}

export async function pushToGist(
  credentials: GistCredentials,
  locale: Locale = 'en',
): Promise<SyncResult> {
  if (!credentials.token) {
    throw new Error(translate(locale, 'gist.error.missingToken'))
  }
  const snapshot = await createSnapshot()
  const content = snapshotToJSON(snapshot)
  const body = JSON.stringify({
    description: 'MONOLITH · private offline backup',
    public: false,
    files: { [FILE_NAME]: { content } },
  })

  const isUpdate = Boolean(credentials.gistId)
  const response = await fetch(
    isUpdate ? `${API}/gists/${credentials.gistId}` : `${API}/gists`,
    {
      method: isUpdate ? 'PATCH' : 'POST',
      headers: headers(credentials.token),
      body,
    },
  )

  if (!response.ok) throw await errorFor(response, locale)
  const gist = (await response.json()) as GistResponse
  const syncedAt = new Date().toISOString()
  saveGistCredentials({ token: credentials.token, gistId: gist.id })
  writeString(STORAGE_KEYS.gistSyncedAt, syncedAt)
  return { gistId: gist.id, url: gist.html_url, syncedAt }
}

export async function pullFromGist(
  credentials: GistCredentials,
  locale: Locale = 'en',
): Promise<BackupPayload> {
  if (!credentials.token || !credentials.gistId) {
    throw new Error(translate(locale, 'gist.error.missingCredentials'))
  }
  const response = await fetch(`${API}/gists/${credentials.gistId}`, {
    headers: headers(credentials.token),
  })
  if (!response.ok) throw await errorFor(response, locale)
  const gist = (await response.json()) as GistResponse
  const file = gist.files[FILE_NAME]
  if (!file) throw new Error(translate(locale, 'gist.error.notBackup'))

  let content = file.content ?? ''
  if (file.truncated && file.raw_url) {
    const raw = await fetch(file.raw_url, { headers: headers(credentials.token) })
    if (!raw.ok) throw await errorFor(raw, locale)
    content = await raw.text()
  }
  const payload = parseBackup(content, locale)
  saveGistCredentials({ token: credentials.token, gistId: credentials.gistId })
  return payload
}

export async function checkToken(token: string, locale: Locale = 'en'): Promise<string> {
  const response = await fetch(`${API}/user`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
  })
  if (!response.ok) throw await errorFor(response, locale)
  const user = (await response.json()) as { login?: string }
  return user.login ?? 'GitHub'
}
