import Geolocation, { type GeolocationResponse } from '@react-native-community/geolocation'
import { PermissionsAndroid, Platform } from 'react-native'

export interface Fix {
  latitude: number
  longitude: number
  accuracy: number | null
  speed: number | null
  heading: number | null
  timestamp: number
}

export class LocationError extends Error {
  code: 'PERMISSION_DENIED' | 'UNAVAILABLE' | 'TIMEOUT'
  constructor(code: LocationError['code'], message: string) {
    super(message)
    this.code = code
  }
}

export async function ensureLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION)
    return res === PermissionsAndroid.RESULTS.GRANTED
  }
  return new Promise((resolve) => Geolocation.requestAuthorization(() => resolve(true), () => resolve(false)))
}

export function toFix(p: GeolocationResponse): Fix {
  return {
    latitude: p.coords.latitude,
    longitude: p.coords.longitude,
    accuracy: p.coords.accuracy ?? null,
    speed: p.coords.speed ?? null,
    heading: p.coords.heading != null && p.coords.heading >= 0 ? p.coords.heading : null,
    timestamp: p.timestamp,
  }
}

const mapError = (e: { code: number; message: string }) =>
  new LocationError(e.code === 1 ? 'PERMISSION_DENIED' : e.code === 3 ? 'TIMEOUT' : 'UNAVAILABLE', e.message)

/** A fresh high-accuracy fix (never a cached one older than `maxAgeMs`). */
export async function getCurrentFix(opts: { timeoutMs?: number; maxAgeMs?: number } = {}): Promise<Fix> {
  if (!(await ensureLocationPermission())) throw new LocationError('PERMISSION_DENIED', 'Location permission denied')
  return new Promise((resolve, reject) =>
    Geolocation.getCurrentPosition(
      (p) => resolve(toFix(p)),
      (e) => reject(mapError(e)),
      { enableHighAccuracy: true, timeout: opts.timeoutMs ?? 20000, maximumAge: opts.maxAgeMs ?? 0 },
    ),
  )
}

export function watchFixes(onFix: (f: Fix) => void, onError: (e: LocationError) => void, distanceFilter = 10): () => void {
  const id = Geolocation.watchPosition((p) => onFix(toFix(p)), (e) => onError(mapError(e)), {
    enableHighAccuracy: true, distanceFilter, interval: 5000, fastestInterval: 3000,
  })
  return () => Geolocation.clearWatch(id)
}

/** Great-circle distance in metres (display only; the server computes the authoritative value). */
export function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const R = 6371000
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLng = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
