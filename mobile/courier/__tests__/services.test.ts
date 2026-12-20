import type { Fix } from '@volidam/shared'
import type { Offer } from '../src/api'
import { LocationTracker, shouldSend } from '../src/services/locationTracker'
import { dropExpired, reduceOffers, secondsLeft } from '../src/services/offers'
import { MAX_PHOTO_AGE_MS, validateProof } from '../src/services/proof'

const fix = (accuracy: number | null = 10): Fix => ({ latitude: 41.3, longitude: 69.2, accuracy, speed: null, heading: null, timestamp: 1_700_000_000_000 })
const offer = (id: string, expiresInS: number, now = Date.now()): Offer => ({
  offer_id: id, kind: 'OFFER', is_batch: false, order_count: 1, title: 'Yangi buyurtma', orders: [], distance_m: 500, route_km: null,
  estimated_minutes: null, expires_at: new Date(now + expiresInS * 1000).toISOString(), status: 'PENDING',
})

describe('offers', () => {
  it('counts down and drops expired offers', () => {
    const now = Date.now()
    expect(secondsLeft(offer('a', 30, now), now)).toBe(30)
    expect(secondsLeft(offer('a', -5, now), now)).toBe(0)
    expect(dropExpired([offer('a', 10, now), offer('b', -1, now)], now).map((o) => o.offer_id)).toEqual(['a'])
  })
  it('applies realtime events', () => {
    let list = reduceOffers([], 'offers.snapshot', { offers: [offer('a', 30)] })
    list = reduceOffers(list, 'offer.new', offer('b', 30))
    list = reduceOffers(list, 'offer.new', offer('b', 30)) // duplicate delivery
    expect(list.map((o) => o.offer_id)).toEqual(['b', 'a'])
    list = reduceOffers(list, 'offer.withdrawn', { offer_id: 'a' })
    list = reduceOffers(list, 'offer.expired', { offer_id: 'b' })
    expect(list).toEqual([])
  })
})

describe('location tracker', () => {
  it('throttles and drops inaccurate fixes', () => {
    expect(shouldSend(null, fix(), 0, 5000, 500)).toBe(true)
    expect(shouldSend(null, fix(900), 0, 5000, 500)).toBe(false)
    expect(shouldSend({ at: 1000, fix: fix() }, fix(), 3000, 5000, 500)).toBe(false)
    expect(shouldSend({ at: 1000, fix: fix() }, fix(), 6000, 5000, 500)).toBe(true)
  })
  it('sends over the socket and falls back to REST when disconnected', () => {
    const socketMsgs: object[] = []
    let socketUp = true
    const rest = jest.fn().mockResolvedValue({})
    const t = new LocationTracker({ minIntervalMs: 5000, maxAccuracyM: 500, sendSocket: (m) => { if (socketUp) socketMsgs.push(m); return socketUp }, sendRest: rest })
    t.handle(fix(), 0)
    expect(socketMsgs[0]).toMatchObject({ type: 'location.update', latitude: 41.3, longitude: 69.2, accuracy: 10 })
    t.handle(fix(), 1000) // throttled
    socketUp = false
    t.handle(fix(), 6000)
    expect(socketMsgs).toHaveLength(1)
    expect(rest).toHaveBeenCalledTimes(1)
  })
})

describe('delivery proof pre-checks', () => {
  const now = 1_700_000_100_000
  it('requires a camera photo and a GPS fix', () => {
    expect(validateProof(null, now).ok).toBe(false)
    expect(validateProof({ photo: { uri: 'file:///p.jpg' }, capturedAt: now, fix: null }, now).ok).toBe(false)
    expect(validateProof({ photo: { uri: 'file:///p.jpg' }, capturedAt: now, fix: fix() }, now).ok).toBe(true)
  })
  it('rejects stale photos and warns about poor accuracy', () => {
    expect(validateProof({ photo: { uri: 'x' }, capturedAt: now - MAX_PHOTO_AGE_MS - 1, fix: fix() }, now).ok).toBe(false)
    const res = validateProof({ photo: { uri: 'x' }, capturedAt: now, fix: fix(150) }, now)
    expect(res.ok).toBe(true)
    expect(res.warnings).toHaveLength(1)
  })
})
