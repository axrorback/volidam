import type { Offer } from '../api'

/** Seconds until an offer expires, using a server-clock offset measured on connect. */
export function secondsLeft(offer: Pick<Offer, 'expires_at'>, now = Date.now(), serverOffsetMs = 0): number {
  return Math.max(0, Math.floor((Date.parse(offer.expires_at) - (now + serverOffsetMs)) / 1000))
}

/** Apply a realtime event to the list of pending offers. */
export function reduceOffers(offers: Offer[], type: string, payload: unknown): Offer[] {
  switch (type) {
    case 'offers.snapshot':
      return (payload as { offers: Offer[] }).offers
    case 'offer.new':
    case 'offer.batch': {
      const o = payload as Offer
      return [o, ...offers.filter((x) => x.offer_id !== o.offer_id)]
    }
    case 'offer.withdrawn':
    case 'offer.expired':
    case 'offer.cancelled': {
      const id = (payload as { offer_id: string }).offer_id
      return offers.filter((x) => x.offer_id !== id)
    }
    default:
      return offers
  }
}

export function dropExpired(offers: Offer[], now = Date.now()): Offer[] {
  return offers.filter((o) => secondsLeft(o, now) > 0)
}
