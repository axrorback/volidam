import { api, uuid } from '@volidam/shared'

export interface Category { id: string; name: string; slug: string; description: string; image: string | null }
export interface Product {
  id: string; name: string; slug: string; description: string; category: Category; volume_liters: string
  price: string; discount_price: string | null; effective_price: string; discount_percent: number | null; currency: string
  image: string | null; images: { id: string; image: string }[]; sku: string; is_featured: boolean; available_quantity: number; is_available: boolean
}
export interface Banner { id: string; title: string; description: string; image: string | null; target_type: string; target_value: string }
export interface HomeFeed { banners: Banner[]; categories: Category[]; featured: Product[]; discounts: Product[]; popular: Product[]; recently_purchased: Product[] }
export interface Page<T> { count: number; page: number; next: string | null; results: T[] }

export interface CartLine {
  id: string; product: { id: string; name: string; volume_liters: string; image: string | null; sku: string }
  quantity: number; unit_price: string; original_unit_price: string; line_total: string; line_discount: string; available_quantity: number; issues: string[]
}
export interface Cart { items: CartLine[]; item_count: number; subtotal: string; discount: string; delivery_fee: string; total: string; currency: string; total_volume_liters: string; is_valid: boolean; issues: string[] }

export interface Address {
  id: string; title: 'HOME' | 'WORK' | 'OTHER'; label: string; full_address: string; entrance: string; floor: string; apartment: string
  instructions: string; latitude: number; longitude: number; gps_accuracy: number | null; is_default: boolean
}
export type AddressInput = Omit<Address, 'id' | 'is_default'> & { is_default?: boolean }

export interface OrderListItem { id: string; order_number: string; status: string; payment_method: 'CASH' | 'CLICK'; payment_status: string; total_amount: string; currency: string; item_count: number; created_at: string; delivered_at: string | null }
export interface OrderDetail extends OrderListItem {
  subtotal: string; discount: string; delivery_fee: string; total_volume_liters: string
  delivery_address: { full_address?: string; entrance?: string; floor?: string; apartment?: string; instructions?: string }
  delivery_point: { latitude: number; longitude: number }; notes: string
  items: { id: string; product_name: string; volume_liters: string; unit_price: string; quantity: number; total_price: string }[]
  history: { previous_status: string; new_status: string; comment: string; created_at: string }[]
  courier: { id: string; full_name: string; phone: string } | null
  payment: { id: string; method: string; status: string; amount: string; paid_at: string | null } | null
  cancel_reason: string; cancelled_at: string | null
  click?: { payment_id: string; payment_url: string; amount: string } | { error: string }
}
export interface Tracking {
  order_id: string; order_number: string; status: string; payment_status: string
  destination: { latitude: number; longitude: number }
  courier: { id: string; full_name: string; phone?: string; location?: { latitude: number; longitude: number; accuracy?: number | null; recorded_at?: string } | null } | null
  timeline: { status: string; reached_at: string | null }[]
  is_active: boolean
}
export interface CheckoutPreview { address: Record<string, unknown>; distance_from_current_m: number | null; summary: Cart }

export const catalogApi = {
  home: () => api.get<HomeFeed>('/catalog/home/'),
  categories: () => api.get<Category[]>('/catalog/categories/'),
  products: (params: { category?: string; search?: string; page?: number; ordering?: string }) => api.get<Page<Product>>('/catalog/products/', params),
  product: (id: string) => api.get<Product>(`/catalog/products/${id}/`),
  bannerClick: (id: string) => api.post(`/catalog/banners/${id}/click/`).catch(() => undefined),
}

export const cartApi = {
  get: () => api.get<Cart>('/cart/'),
  add: (productId: string, quantity = 1) => api.post<Cart>('/cart/items/', { product_id: productId, quantity }),
  update: (itemId: string, quantity: number) => api.patch<Cart>(`/cart/items/${itemId}/`, { quantity }),
  remove: (itemId: string) => api.delete<Cart>(`/cart/items/${itemId}/`),
  clear: () => api.delete<Cart>('/cart/clear/'),
}

export const addressApi = {
  list: () => api.get<Page<Address> | Address[]>('/addresses/').then((r) => (Array.isArray(r) ? r : r.results)),
  create: (a: AddressInput) => api.post<Address>('/addresses/', a),
  update: (id: string, a: Partial<AddressInput>) => api.patch<Address>(`/addresses/${id}/`, a),
  remove: (id: string) => api.delete(`/addresses/${id}/`),
  setDefault: (id: string) => api.post<Address>(`/addresses/${id}/set-default/`),
  reverse: (latitude: number, longitude: number) => api.get<{ found: boolean; address: { full_address: string } | null }>('/addresses/reverse-geocode/', { latitude, longitude }),
}

export interface CheckoutInput {
  address_id: string; payment_method: 'CASH' | 'CLICK'; address_confirmed: boolean; notes?: string
  current_latitude?: number | null; current_longitude?: number | null
}

export const orderApi = {
  list: (page = 1) => api.get<Page<OrderListItem>>('/orders/', { page }),
  detail: (id: string) => api.get<OrderDetail>(`/orders/${id}/`),
  tracking: (id: string) => api.get<Tracking>(`/orders/${id}/tracking/`),
  preview: (input: Omit<CheckoutInput, 'payment_method' | 'address_confirmed' | 'notes'>) => api.post<CheckoutPreview>('/orders/checkout/preview/', input),
  /**
   * The idempotency key is created once per checkout attempt by the caller and
   * reused on retries, so a timeout + retry can never create two orders.
   */
  checkout: (input: CheckoutInput, idempotencyKey: string) => api.post<OrderDetail>('/orders/checkout/', input, { headers: { 'Idempotency-Key': idempotencyKey } }),
  cancel: (id: string, reason: string) => api.post<OrderDetail>(`/orders/${id}/cancel/`, { reason }),
  clickLink: (orderId: string) => api.post<{ payment_id: string; payment_url: string; amount: string }>('/payments/click/initialize/', { order_id: orderId }),
}

export const newIdempotencyKey = uuid
