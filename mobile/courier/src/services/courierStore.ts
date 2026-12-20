import { RealtimeSocket, type WsEvent } from '@volidam/shared'
import { create } from 'zustand'
import { courierApi, type CourierProfile, type Offer } from '../api'
import { LocationTracker } from './locationTracker'
import { dropExpired, reduceOffers } from './offers'

interface CourierState {
  profile: CourierProfile | null
  offers: Offer[]
  connected: boolean
  lastLocationAt: number | null
  locationError: string | null
  /** bumped on order-related realtime events so screens refetch */
  orderVersion: number
  start: () => void
  stop: () => void
  refreshProfile: () => Promise<void>
  setOnline: (online: boolean) => Promise<void>
  removeOffer: (id: string) => void
  pruneOffers: () => void
}

let socket: RealtimeSocket | null = null
let tracker: LocationTracker | null = null
let offSocket: (() => void) | null = null

const ORDER_EVENTS = new Set(['order.status', 'order.unassigned', 'order.cancelled', 'order.assigned', 'reconnected'])

export const useCourier = create<CourierState>((set, get) => {
  const syncTracker = () => {
    if (get().profile?.is_online) tracker?.start()
    else tracker?.stop()
  }
  const onEvent = (e: WsEvent) => {
    if (e.type.startsWith('offer')) set({ offers: reduceOffers(get().offers, e.type, e.payload) })
    if (ORDER_EVENTS.has(e.type)) set({ orderVersion: get().orderVersion + 1 })
    if (e.type === 'reconnected') {
      void courierApi.offers().then((offers) => set({ offers }), () => undefined)
      void get().refreshProfile()
    }
    if (e.type === 'location.ack') set({ lastLocationAt: Date.now(), locationError: null })
    if (e.type === 'error') {
      const p = e.payload as { code?: string; message?: string }
      if (p.code?.startsWith('LOCATION') || p.code === 'INVALID_LOCATION') set({ locationError: p.message ?? p.code ?? null })
    }
  }
  return {
    profile: null,
    offers: [],
    connected: false,
    lastLocationAt: null,
    locationError: null,
    orderVersion: 0,
    start: () => {
      if (socket) return
      socket = new RealtimeSocket('/ws/courier/')
      const offEv = socket.on(onEvent)
      const offState = socket.onState((connected) => set({ connected }))
      offSocket = () => { offEv(); offState() }
      tracker = new LocationTracker({
        minIntervalMs: 5000,
        maxAccuracyM: 500,
        sendSocket: (msg) => socket?.send(msg) ?? false,
        sendRest: (fix) => courierApi.location({ ...fix, timestamp: new Date(fix.timestamp).toISOString() }).then(() => set({ lastLocationAt: Date.now() })),
        onError: (err) => set({ locationError: err.message }),
      })
      socket.start()
      void get().refreshProfile()
    },
    stop: () => {
      tracker?.stop()
      offSocket?.()
      socket?.stop()
      socket = null
      tracker = null
      set({ profile: null, offers: [], connected: false })
    },
    /** Best effort: keeps the last known profile when the network is down. */
    refreshProfile: async () => {
      try {
        const profile = await courierApi.profile()
        set({ profile })
        syncTracker()
      } catch {
        /* offline: retried on reconnect / app foreground */
      }
    },
    setOnline: async (online) => {
      const profile = online ? await courierApi.online() : await courierApi.offline()
      set({ profile, offers: online ? get().offers : [] })
      syncTracker()
    },
    removeOffer: (id) => set({ offers: get().offers.filter((o) => o.offer_id !== id) }),
    pruneOffers: () => set({ offers: dropExpired(get().offers) }),
  }
})
