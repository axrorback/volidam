import AsyncStorage from '@react-native-async-storage/async-storage'
import { uuid } from '../api/ids'

const KEY = 'volidam.device_id'
let cached: string | null = null

/** Random per-install identifier (not a hardware id) used to label sessions and push tokens. */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached
  const existing = await AsyncStorage.getItem(KEY)
  if (existing) {
    cached = existing
    return existing
  }
  const id = uuid()
  await AsyncStorage.setItem(KEY, id)
  cached = id
  return id
}
