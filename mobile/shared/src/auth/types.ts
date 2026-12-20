export type Role = 'CUSTOMER' | 'COURIER' | 'OPERATOR' | 'ADMIN' | 'SUPERADMIN'

export interface User {
  id: string
  phone: string
  full_name: string
  role: Role
  avatar: string | null
  is_active: boolean
  date_joined: string
}

export interface OtpRequestResult { challenge_id: string; expires_in: number; resend_in: number }

export type VerifyResult =
  | { status: 'authenticated'; access: string; refresh: string; user: User }
  | { status: 'registration_required'; registration_token: string }

export interface RegistrationAddress {
  title: 'HOME' | 'WORK' | 'OTHER'
  full_address: string
  latitude: number
  longitude: number
  entrance?: string
  floor?: string
  apartment?: string
  instructions?: string
  gps_accuracy?: number | null
}
