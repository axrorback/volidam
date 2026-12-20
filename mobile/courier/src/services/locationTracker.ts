import { watchFixes, type Fix, type LocationError } from '@volidam/shared'

export interface TrackerOptions {
  /** Minimum seconds between updates (server enforces its own minimum too). */
  minIntervalMs: number
  /** Fixes worse than this are dropped (server also rejects them). */
  maxAccuracyM: number
  /** Send via the open socket; return false when it is not connected. */
  sendSocket: (msg: object) => boolean
  /** REST fallback. */
  sendRest: (fix: Fix) => Promise<unknown>
  onError?: (e: LocationError) => void
  onSent?: (fix: Fix) => void
}

export function shouldSend(last: { at: number; fix: Fix } | null, fix: Fix, now: number, minIntervalMs: number, maxAccuracyM: number): boolean {
  if (fix.accuracy != null && fix.accuracy > maxAccuracyM) return false
  if (!last) return true
  return now - last.at >= minIntervalMs
}

/**
 * Foreground location reporting while the courier is online. Background
 * tracking (Android foreground service / iOS background mode) is not
 * implemented yet: tracking pauses when the app is backgrounded. See
 * docs/mobile-development.md.
 */
export class LocationTracker {
  private stopWatch: (() => void) | null = null
  private last: { at: number; fix: Fix } | null = null
  latest: Fix | null = null

  constructor(private readonly opts: TrackerOptions) {}

  get running() {
    return this.stopWatch !== null
  }

  start() {
    if (this.stopWatch) return
    this.stopWatch = watchFixes((fix) => this.handle(fix), (e) => this.opts.onError?.(e))
  }

  stop() {
    this.stopWatch?.()
    this.stopWatch = null
  }

  handle(fix: Fix, now = Date.now()) {
    this.latest = fix
    if (!shouldSend(this.last, fix, now, this.opts.minIntervalMs, this.opts.maxAccuracyM)) return
    this.last = { at: now, fix }
    const msg = {
      type: 'location.update', latitude: fix.latitude, longitude: fix.longitude, accuracy: fix.accuracy,
      speed: fix.speed, heading: fix.heading, timestamp: new Date(fix.timestamp).toISOString(),
    }
    if (!this.opts.sendSocket(msg)) void this.opts.sendRest(fix).catch(() => undefined)
    this.opts.onSent?.(fix)
  }
}
