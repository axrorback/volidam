import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { Address } from './api'

export type AuthStackParams = {
  Phone: undefined
  Otp: { phone: string; resendIn: number }
  Register: { registrationToken: string }
}

export type MainStackParams = {
  Tabs: undefined
  Product: { id: string }
  Catalog: { categoryId?: string; title?: string }
  Checkout: undefined
  Payment: { orderId: string; paymentUrl?: string }
  OrderDetail: { id: string }
  Addresses: { selectMode?: boolean } | undefined
  AddressForm: { address?: Address } | undefined
  Notifications: undefined
  Support: undefined
  SupportChat: { id: string }
  NewConversation: { orderId?: string; orderNumber?: string } | undefined
}

export type TabParams = { Home: undefined; Shop: undefined; Cart: undefined; Orders: undefined; Profile: undefined }

export type MainProps<K extends keyof MainStackParams> = NativeStackScreenProps<MainStackParams, K>
export type AuthProps<K extends keyof AuthStackParams> = NativeStackScreenProps<AuthStackParams, K>
