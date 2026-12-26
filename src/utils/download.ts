import { isNativeAndroid, nativeShareFile } from './native'

export const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('read failed'))
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.readAsDataURL(blob)
  })

export const downloadBlob = (blob: Blob, filename: string, shareText?: string): void => {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  void shareText
}

export const exportBlob = async (blob: Blob, filename: string, shareText?: string): Promise<'shared' | 'downloaded'> => {
  if (isNativeAndroid()) {
    try {
      const base64 = await blobToBase64(blob)
      const shared = await nativeShareFile(base64, filename, blob.type || 'application/octet-stream', shareText)
      if (shared) return 'shared'
    } catch {
    }
  }
  downloadBlob(blob, filename, shareText)
  return 'downloaded'
}
