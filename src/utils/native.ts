/**
 * Thin, typed bridge to the custom Android plugin `MonolithNative`.
 * Every helper degrades to a safe no-op on the web/PWA build.
 */
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface InstalledApp {
  packageName: string
  label: string
}

export interface NativePermissionStatus {
  accessibility: boolean
  notificationPolicy: boolean
  notifications: boolean
}

export interface NativeActionLabels {
  blockedTitle: string
  blockedBody: string
  blockedHold: string
  blockedUnlocking: string
  blockedUnlocked: string
  blockedEmergency: string
  blockedEmergencyNone: string
  blockedBack: string
  blockedHome: string
  blockedGrace: string
  blockedDone: string
  notifRunning: string
}

export interface NativeSyncPayload {
  blockedApps: string[]
  blockDuringFocus: boolean
  silenceMonolith: boolean
  monolithMinutes: number
  unlockHoldMs: number
  emergencyUnlocks: number
  labels: NativeActionLabels
}

export interface NativePendingAction {
  action: string
  text?: string
  min?: number
  monolith?: boolean
}

export interface NativeFocusOptions {
  endsAt: number
  durationSeconds: number
  title: string
  monolith: boolean
}

interface MonolithNativeBridge {
  getInstalledApps(): Promise<{ apps: InstalledApp[] }>
  getPermissionStatus(): Promise<NativePermissionStatus>
  requestNotificationPermission(): Promise<void>
  openAccessibilitySettings(): Promise<void>
  openNotificationPolicySettings(): Promise<void>
  openAppNotificationSettings(): Promise<void>
  syncSettings(options: { json: string }): Promise<void>
  startFocus(options: NativeFocusOptions): Promise<void>
  stopFocus(): Promise<void>
  updateWidget(options: { snapshot: string }): Promise<void>
  getPendingAction(): Promise<NativePendingAction>
  shareFile(options: { base64: string; filename: string; mime: string; text?: string }): Promise<{ shared: boolean }>
  addListener(
    eventName: 'pendingAction',
    listener: (data: NativePendingAction) => void,
  ): Promise<PluginListenerHandle>
}

const Native = registerPlugin<MonolithNativeBridge>('MonolithNative')

export const isNativeAndroid = (): boolean => {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
  } catch {
    return false
  }
}

const WEB_PERMISSIONS: NativePermissionStatus = {
  accessibility: false,
  notificationPolicy: false,
  notifications: true,
}

export const getNativePermissionStatus = async (): Promise<NativePermissionStatus> => {
  if (!isNativeAndroid()) return WEB_PERMISSIONS
  try {
    return await Native.getPermissionStatus()
  } catch {
    return WEB_PERMISSIONS
  }
}

export const requestNativeNotificationPermission = async (): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.requestNotificationPermission()
  } catch {
    /* ignore */
  }
}

export const openAccessibilitySettings = async (): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.openAccessibilitySettings()
  } catch {
    /* ignore */
  }
}

export const openNotificationPolicySettings = async (): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.openNotificationPolicySettings()
  } catch {
    /* ignore */
  }
}

export const openAppNotificationSettings = async (): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.openAppNotificationSettings()
  } catch {
    /* ignore */
  }
}

export const getInstalledApps = async (): Promise<InstalledApp[]> => {
  if (!isNativeAndroid()) return []
  try {
    const result = await Native.getInstalledApps()
    return result.apps ?? []
  } catch {
    return []
  }
}

export const syncNativeSettings = async (payload: NativeSyncPayload): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.syncSettings({ json: JSON.stringify(payload) })
  } catch {
    /* ignore */
  }
}

export const nativeStartFocus = async (options: NativeFocusOptions): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.startFocus(options)
  } catch {
    /* ignore */
  }
}

export const nativeStopFocus = async (): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.stopFocus()
  } catch {
    /* ignore */
  }
}

export const nativeUpdateWidget = async (snapshot: string): Promise<void> => {
  if (!isNativeAndroid()) return
  try {
    await Native.updateWidget({ snapshot })
  } catch {
    /* ignore */
  }
}

export const getNativePendingAction = async (): Promise<NativePendingAction | null> => {
  if (!isNativeAndroid()) return null
  try {
    const pending = await Native.getPendingAction()
    return pending && pending.action && pending.action !== 'none' ? pending : null
  } catch {
    return null
  }
}

export const addNativeActionListener = async (
  listener: (action: NativePendingAction) => void,
): Promise<PluginListenerHandle | null> => {
  if (!isNativeAndroid()) return null
  try {
    return await Native.addListener('pendingAction', listener)
  } catch {
    return null
  }
}

/** Shares any base64-encoded file through the Android share sheet. */
export const nativeShareFile = async (
  base64: string,
  filename: string,
  mime: string,
  text?: string,
): Promise<boolean> => {
  if (!isNativeAndroid()) return false
  try {
    const result = await Native.shareFile({ base64, filename, mime, text })
    return Boolean(result.shared)
  } catch {
    return false
  }
}
