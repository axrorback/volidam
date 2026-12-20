import type { NativeStackScreenProps } from '@react-navigation/native-stack'

export type AuthStackParams = { Phone: undefined; Otp: { phone: string; resendIn: number } }
export type MainStackParams = {
  Tabs: undefined
  OrderDetail: { id: string }
  DeliveryProof: { id: string }
  FailOrder: { id: string }
  Notifications: undefined
  Support: undefined
  SupportChat: { id: string }
  NewConversation: { orderId?: string; orderNumber?: string } | undefined
}
export type TabParams = { Dashboard: undefined; Orders: undefined; Profile: undefined }
export type MainProps<K extends keyof MainStackParams> = NativeStackScreenProps<MainStackParams, K>
