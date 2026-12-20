export function formatMoney(v: string | number | null | undefined, currency = "so'm"): string {
  if (v == null || v === '') return '—'
  const n = Math.round(Number(v))
  const s = Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${n < 0 ? '-' : ''}${s} ${currency}`
}

export function formatDateTime(v: string | null | undefined): string {
  if (!v) return '—'
  const d = new Date(v)
  const pad = (x: number) => String(x).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatTime(v: string | null | undefined): string {
  if (!v) return ''
  const d = new Date(v)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatDistance(m: number | null | undefined): string {
  if (m == null) return '—'
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return h ? `${h} soat ${m} daq` : `${m} daq`
}

/** Normalise user input like "90 123 45 67" to +998901234567. Validation stays on the server. */
export function normalizeUzPhone(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (digits.length === 9) return `+998${digits}`
  if (digits.startsWith('998')) return `+${digits}`
  return input.startsWith('+') ? `+${digits}` : `+${digits}`
}

export const ORDER_STATUS: Record<string, string> = {
  PENDING_PAYMENT: "To'lov kutilmoqda",
  CONFIRMED: 'Tasdiqlandi',
  PREPARING: 'Tayyorlanmoqda',
  READY_FOR_DISPATCH: 'Kuryer qidirilmoqda',
  ASSIGNED: 'Kuryer biriktirildi',
  ACCEPTED: 'Kuryer qabul qildi',
  PICKED_UP: 'Kuryer oldi',
  ON_THE_WAY: "Yo'lda",
  DELIVERED: 'Yetkazildi',
  CANCELLED: 'Bekor qilindi',
  FAILED_DELIVERY: 'Yetkazib bo\'lmadi',
  RETURNED: 'Qaytarildi',
}

export const PAYMENT_STATUS: Record<string, string> = {
  UNPAID: "To'lanmagan",
  PENDING: "To'lov kutilmoqda",
  PAID: "To'langan",
  FAILED: "To'lov o'tmadi",
  CANCELLED: 'Bekor qilingan',
  REFUND_PENDING: 'Qaytarilmoqda',
  REFUNDED: 'Qaytarilgan',
}
