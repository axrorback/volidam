import * as Keychain from 'react-native-keychain'

/**
 * Token storage. The access token lives only in memory; the refresh token is
 * stored in the iOS Keychain / Android Keystore-backed storage, never in
 * AsyncStorage.
 */
const SERVICE = 'uz.volidam.session'

let accessToken: string | null = null

export const tokens = {
  getAccess: () => accessToken,
  setAccess: (t: string | null) => {
    accessToken = t
  },
  async getRefresh(): Promise<string | null> {
    const res = await Keychain.getGenericPassword({ service: SERVICE })
    return res ? res.password : null
  },
  async setRefresh(t: string): Promise<void> {
    await Keychain.setGenericPassword('refresh', t, { service: SERVICE, accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY })
  },
  async clear(): Promise<void> {
    accessToken = null
    await Keychain.resetGenericPassword({ service: SERVICE })
  },
}
