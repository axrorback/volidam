import { api } from '@volidam/shared'

export interface CourierProfile {
  id: string; full_name: string; phone: string; is_authorized: boolean; is_online: boolean; vehicle_type: string
  vehicle_capacity_liters: number | null; max_active_orders: number | null; total_delivered: number; total_failed: number
  average_delivery_seconds: number | null; working_since: string | null; last_online_at: string | null
  active_orders: number; capacity_liters: number; max_active_orders_effective: number; can_accept_orders: boolean
}
export interface OfferOrder {
  order_id: string; order_number: string; sequence: number; address: string; latitude: number; longitude: number
  total_amount: string; payment_method: 'CASH' | 'CLICK'; payment_status: string; volume_liters: string; item_count: number
}
export interface Offer {
  offer_id: string; kind: 'OFFER' | 'ASSIGNMENT'; is_batch: boolean; order_count: number; title: string; orders: OfferOrder[]
  distance_m: number | null; route_km: number | null; estimated_minutes: number | null; expires_at: string; status: string
}
export interface CourierOrder {
  id: string; order_number: string; status: string
  customer: { full_name: string; phone?: string }
  delivery_address: { full_address?: string; entrance?: string; floor?: string; apartment?: string; instructions?: string }
  destination: { latitude: number; longitude: number }
  warehouse: { id: string; name: string; address: string; requires_pickup: boolean; latitude: number; longitude: number } | null
  items: { product_name: string; volume_liters: string; quantity: number }[]
  total_amount: string; currency: string; payment_method: 'CASH' | 'CLICK'; payment_status: string; notes: string
  total_volume_liters: string; delivery_review: string; accepted_at: string | null; picked_up_at: string | null; delivered_at: string | null; created_at: string
}
export interface Stats {
  delivered: number; failed: number; active: number; cash_collected: string; delivered_value: string; delivery_fees: string
  offers_accepted: number; offers_rejected: number; offers_expired: number; lifetime_delivered: number
}
export interface Shift { id: string; started_at: string; ended_at: string | null; end_reason: string; duration_seconds: number | null }
export interface Verification { result: 'VERIFIED' | 'WARNING' | 'LOW_ACCURACY' | 'CRITICAL'; distance_m: number; review_status: string }
export type FailReason = 'CUSTOMER_NOT_FOUND' | 'CUSTOMER_NO_ANSWER' | 'CUSTOMER_REFUSED' | 'ADDRESS_INCORRECT' | 'OTHER'
interface Page<T> { results: T[]; next: string | null; page: number; count: number }

export interface ProofInput {
  photo: { uri: string; type?: string; fileName?: string }
  latitude: number; longitude: number; accuracy: number | null; captured_at: string; note?: string
}

export const courierApi = {
  profile: () => api.get<CourierProfile>('/courier/profile/'),
  online: () => api.post<CourierProfile>('/courier/online/'),
  offline: () => api.post<CourierProfile>('/courier/offline/'),
  shift: () => api.get<{ current: Shift | null; history: Shift[] }>('/courier/shift/'),
  statistics: (date_from?: string, date_to?: string) => api.get<Stats>('/courier/statistics/', { date_from, date_to }),
  location: (fix: { latitude: number; longitude: number; accuracy: number | null; speed: number | null; heading: number | null; timestamp: string }) =>
    api.post('/courier/location/', fix),
  offers: () => api.get<Offer[]>('/courier/offers/'),
  acceptOffer: (id: string) => api.post<{ orders: CourierOrder[] }>(`/courier/offers/${id}/accept/`),
  rejectOffer: (id: string, reason = '') => api.post(`/courier/offers/${id}/reject/`, { reason }),
  orders: (group: 'active' | 'completed' | 'failed', page = 1) => api.get<Page<CourierOrder>>('/courier/orders/', { group, page }),
  order: (id: string) => api.get<CourierOrder>(`/courier/orders/${id}/`),
  acceptAssignment: (id: string) => api.post<CourierOrder>(`/courier/orders/${id}/accept/`),
  rejectAssignment: (id: string, reason = '') => api.post(`/courier/orders/${id}/reject/`, { reason }),
  pickup: (id: string) => api.post<CourierOrder>(`/courier/orders/${id}/pickup/`),
  start: (id: string) => api.post<CourierOrder>(`/courier/orders/${id}/start/`),
  cashCollected: (id: string, amount: string) => api.post<CourierOrder>(`/courier/orders/${id}/cash-collected/`, { amount }),
  fail: (id: string, reason: FailReason, note = '') => api.post<CourierOrder>(`/courier/orders/${id}/fail/`, { reason, note }),
  release: (id: string, reason: string) => api.post<CourierOrder>(`/courier/orders/${id}/release/`, { reason }),
  complete: (id: string, p: ProofInput) => {
    const form = new FormData()
    form.append('photo', { uri: p.photo.uri, type: p.photo.type ?? 'image/jpeg', name: p.photo.fileName ?? 'proof.jpg' } as unknown as Blob)
    form.append('latitude', String(p.latitude))
    form.append('longitude', String(p.longitude))
    if (p.accuracy != null) form.append('accuracy', String(p.accuracy))
    form.append('captured_at', p.captured_at)
    form.append('note', p.note ?? '')
    form.append('capture_source', 'camera')
    return api.upload<{ order: CourierOrder; verification: Verification }>(`/courier/orders/${id}/complete/`, form)
  },
}
