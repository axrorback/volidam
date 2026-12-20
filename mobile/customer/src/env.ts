/**
 * Build-time endpoints. Defaults target a local backend:
 *  - Android emulator reaches the host machine via 10.0.2.2
 *  - iOS simulator uses localhost
 * Release builds must point to the production HTTPS/WSS domain.
 */
import { Platform } from 'react-native'

const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost'

export const ENV = {
  apiUrl: __DEV__ ? `http://${host}:8000/api/v1` : 'https://api.volidam.uz/api/v1',
  wsUrl: __DEV__ ? `ws://${host}:8000` : 'wss://api.volidam.uz',
  /** Deep link Click redirects back to after payment (configure as return_url on the backend). */
  paymentReturnScheme: 'volidam://payment-return',
}
