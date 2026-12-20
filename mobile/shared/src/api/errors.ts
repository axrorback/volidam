/** Error raised for every failed API call. `code` comes from the backend error envelope. */
export class ApiError extends Error {
  code: string
  status: number
  details?: unknown
  constructor(code: string, message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/** User-facing Uzbek messages for backend error codes. Unknown codes fall back to the server message. */
const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: "Internet aloqasi yo'q. Qayta urinib ko'ring.",
  INVALID_OTP: "Kod noto'g'ri yoki muddati tugagan.",
  OTP_EXPIRED: "Kod muddati tugadi. Yangi kod so'rang.",
  OTP_ATTEMPTS_EXCEEDED: "Juda ko'p noto'g'ri urinish. Yangi kod so'rang.",
  REGISTRATION_EXPIRED: "Ro'yxatdan o'tish vaqti tugadi. Telefonni qayta tasdiqlang.",
  RATE_LIMITED: "Juda ko'p so'rov. Biroz kuting.",
  COURIER_NOT_AUTHORIZED: "Bu raqam kuryer sifatida ro'yxatdan o'tmagan yoki ruxsat berilmagan. Administratorga murojaat qiling.",
  WRONG_APPLICATION: "Bu hisob boshqa ilova uchun. To'g'ri ilovadan foydalaning.",
  ACCOUNT_SUSPENDED: "Hisobingiz bloklangan. Qo'llab-quvvatlash xizmatiga murojaat qiling.",
  CART_EMPTY: "Savat bo'sh.",
  PRODUCT_UNAVAILABLE: 'Mahsulot hozir mavjud emas.',
  PRODUCT_INACTIVE: 'Mahsulot sotuvda emas.',
  QUANTITY_LIMIT: 'Bitta mahsulotdan juda ko\'p qo\'shildi.',
  INSUFFICIENT_STOCK: "Omborda yetarli mahsulot yo'q.",
  ADDRESS_NOT_CONFIRMED: 'Yetkazish manzilini tasdiqlang.',
  ADDRESS_LIMIT: "Manzillar soni chegaraga yetdi.",
  MIN_ORDER_AMOUNT: 'Buyurtma summasi minimal miqdordan kam.',
  NOT_CANCELLABLE: "Bu buyurtmani endi bekor qilib bo'lmaydi.",
  CLICK_UNAVAILABLE: "Click to'lovi hozircha mavjud emas. Naqd to'lovni tanlang.",
  ORDER_NOT_PAYABLE: "Buyurtma to'lov kutmayapti.",
  OFFER_NOT_AVAILABLE: 'Taklif endi mavjud emas.',
  OFFER_EXPIRED: 'Taklif muddati tugadi.',
  COURIER_AT_CAPACITY: "Sizda faol buyurtmalar soni yoki sig'im chegarasi to'lgan.",
  COURIER_OFFLINE: 'Avval onlayn bo\'ling.',
  INVALID_ORDER_STATE: 'Buyurtma holati bu amalga mos emas. Sahifani yangilang.',
  LOCATION_LOW_ACCURACY: 'GPS aniqligi juda past. Ochiq joyga chiqing.',
  LOCATION_STALE: 'Joylashuv eskirgan. Qayta aniqlang.',
  INVALID_LOCATION: "Joylashuv noto'g'ri.",
  PHOTO_STALE: 'Rasm eskirgan. Yangi rasm oling.',
  DUPLICATE_PHOTO: 'Bu rasm avval yuborilgan. Yangi rasm oling.',
  CAMERA_REQUIRED: 'Rasm faqat kamera orqali olinishi kerak.',
  CONVERSATION_CLOSED: 'Suhbat yopilgan. Yangi murojaat oching.',
  TOO_MANY_OPEN_CHATS: "Ochiq murojaatlaringiz ko'p. Avvalgisini kuting.",
  CASH_NOT_CONFIRMED: "Avval naqd pul olinganini tasdiqlang.",
  PAYMENT_NOT_CONFIRMED: "To'lov hali tasdiqlanmagan.",
  AMOUNT_MISMATCH: "Olingan summa buyurtma summasiga teng emas.",
  REVIEW_PENDING: 'Isbot administrator tekshiruvida.',
  NO_PENDING_ASSIGNMENT: 'Bu buyurtma uchun kutilayotgan biriktirish yo\'q.',
  EMPTY_MESSAGE: "Xabar bo'sh.",
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (MESSAGES[err.code]) return MESSAGES[err.code]
    if (err.code === 'VALIDATION_ERROR' && err.details && typeof err.details === 'object') {
      const first = Object.values(err.details as Record<string, unknown>)[0]
      if (Array.isArray(first) && first.length) return String(first[0])
    }
    return err.message || 'Xatolik yuz berdi'
  }
  if (err instanceof Error) return err.message
  return 'Xatolik yuz berdi'
}
