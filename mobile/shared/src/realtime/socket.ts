import { refreshAccessToken } from '../api/client'
import { tokens } from '../api/tokens'
import { getConfig } from '../config'

export interface WsEvent<T = unknown> { type: string; payload: T }
type Listener = (e: WsEvent) => void
type StateListener = (connected: boolean) => void

/** Close codes used by the backend consumers. */
export const WS_CLOSE = { UNAUTHENTICATED: 4401, FORBIDDEN: 4403, RATE_LIMITED: 4429 } as const

export function backoffDelay(attempt: number): number {
  const base = Math.min(30000, 1000 * 2 ** Math.min(attempt, 5))
  return base / 2 + Math.random() * (base / 2) // jitter
}

/**
 * Authenticated WebSocket with reconnect (exponential backoff + jitter),
 * heartbeat and token refresh on 4401. The server remains the source of
 * truth: listeners receive `{type: 'reconnected'}` after a reconnect so
 * screens can refetch over REST.
 */
export class RealtimeSocket {
  private ws: WebSocket | null = null
  private listeners = new Set<Listener>()
  private stateListeners = new Set<StateListener>()
  private attempt = 0
  private stopped = true
  private timer: ReturnType<typeof setTimeout> | undefined
  private heartbeat: ReturnType<typeof setInterval> | undefined
  connected = false

  constructor(private readonly path: string) {}

  start(): void {
    if (!this.stopped) return
    this.stopped = false
    this.connect()
  }

  stop(): void {
    this.stopped = true
    clearTimeout(this.timer)
    clearInterval(this.heartbeat)
    this.ws?.close()
    this.ws = null
    this.setConnected(false)
  }

  on(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  onState(listener: StateListener): () => void {
    this.stateListeners.add(listener)
    return () => this.stateListeners.delete(listener)
  }

  send(data: unknown): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
      return true
    }
    return false
  }

  private setConnected(v: boolean) {
    if (this.connected === v) return
    this.connected = v
    this.stateListeners.forEach((l) => l(v))
  }

  private emit(e: WsEvent) {
    this.listeners.forEach((l) => l(e))
  }

  private scheduleReconnect() {
    if (this.stopped) return
    this.attempt += 1
    this.timer = setTimeout(() => this.connect(), backoffDelay(this.attempt))
  }

  private connect() {
    if (this.stopped) return
    const token = tokens.getAccess()
    if (!token) {
      refreshAccessToken().then(() => this.connect(), () => this.scheduleReconnect())
      return
    }
    const ws = new WebSocket(`${getConfig().wsUrl}${this.path}?token=${encodeURIComponent(token)}`)
    this.ws = ws
    ws.onopen = () => {
      const wasReconnect = this.attempt > 0
      this.attempt = 0
      this.setConnected(true)
      clearInterval(this.heartbeat)
      this.heartbeat = setInterval(() => this.send({ type: 'ping' }), 25000)
      if (wasReconnect) this.emit({ type: 'reconnected', payload: null })
    }
    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(String(msg.data)) as WsEvent
        if (data.type !== 'pong') this.emit(data)
      } catch {
        /* ignore malformed frames */
      }
    }
    ws.onclose = (ev) => {
      clearInterval(this.heartbeat)
      this.setConnected(false)
      if (this.ws === ws) this.ws = null
      if (this.stopped) return
      if (ev.code === WS_CLOSE.FORBIDDEN) return // not allowed: do not hammer the server
      if (ev.code === WS_CLOSE.UNAUTHENTICATED) {
        refreshAccessToken().then(() => this.connect(), () => undefined)
        return
      }
      this.scheduleReconnect()
    }
  }
}
