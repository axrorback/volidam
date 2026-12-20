import { Platform } from 'react-native'
import { api } from '../api/client'
import { getConfig } from '../config'
import type { OtpRequestResult, RegistrationAddress, User, VerifyResult } from './types'
import { getDeviceId } from './device'

const platform = Platform.OS === 'ios' ? 'ios' : 'android'

export const authApi = {
  requestOtp: (phone: string) => api.post<OtpRequestResult>('/auth/otp/request/', { phone, app: getConfig().app }),
  verifyOtp: async (phone: string, code: string) =>
    api.post<VerifyResult>('/auth/otp/verify/', { phone, code, app: getConfig().app, device_id: await getDeviceId(), platform }),
  register: async (registration_token: string, full_name: string, address: RegistrationAddress) =>
    api.post<Extract<VerifyResult, { status: 'authenticated' }>>('/auth/register/', {
      registration_token, full_name, address, device_id: await getDeviceId(), platform,
    }),
  me: () => api.get<User>('/auth/me/'),
  logout: (refresh: string) => api.post('/auth/logout/', { refresh }),
}
