import { getMessaging, getToken, onMessage, onTokenRefresh, requestPermission, AuthorizationStatus } from '@react-native-firebase/messaging'
import { PermissionsAndroid, Platform } from 'react-native'
import { api } from '../api/client'
import { getDeviceId } from '../auth/device'
import { getConfig } from '../config'

interface DeviceRecord { id: string }

let registeredDeviceId: string | null = null
let unsubscribers: (() => void)[] = []

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS)
    if (res !== PermissionsAndroid.RESULTS.GRANTED) return false
  }
  const status = await requestPermission(getMessaging())
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL
}

async function sendToken(token: string) {
  const device = await api.post<DeviceRecord>('/devices/register/', {
    fcm_token: token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    app: getConfig().app,
    device_id: await getDeviceId(),
  })
  registeredDeviceId = device.id
}

/**
 * Register this install for push. Requires Firebase native config
 * (google-services.json / GoogleService-Info.plist); without it this throws
 * and the caller just logs: the app keeps working with in-app notifications.
 * Delivery is never assumed: the backend records FCM's accept/reject result.
 */
export async function registerForPush(onForeground?: (title: string, body: string, data: Record<string, unknown>) => void): Promise<boolean> {
  if (!(await ensurePermission())) return false
  const messaging = getMessaging()
  await sendToken(await getToken(messaging))
  unsubscribers.forEach((u) => u())
  unsubscribers = [
    onTokenRefresh(messaging, (t) => void sendToken(t).catch(() => undefined)),
    onMessage(messaging, (m) => onForeground?.(m.notification?.title ?? '', m.notification?.body ?? '', (m.data ?? {}) as Record<string, unknown>)),
  ]
  return true
}

/** Deactivate the token server-side on logout so the next user does not get our pushes. */
export async function unregisterPush(): Promise<void> {
  unsubscribers.forEach((u) => u())
  unsubscribers = []
  if (registeredDeviceId) {
    await api.delete(`/devices/${registeredDeviceId}/`).catch(() => undefined)
    registeredDeviceId = null
  }
}
