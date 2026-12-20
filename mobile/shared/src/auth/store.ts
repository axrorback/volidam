import { create } from 'zustand'
import { onSessionExpired, refreshAccessToken } from '../api/client'
import { tokens } from '../api/tokens'
import { authApi } from './api'
import type { User } from './types'

/** `offline`: a stored session exists but the server could not be reached; the app shows a retry screen. */
type Status = 'loading' | 'offline' | 'signedOut' | 'signedIn'

interface AuthState {
  status: Status
  user: User | null
  /** Restore the session from the keychain on app start. */
  bootstrap: () => Promise<void>
  signIn: (access: string, refresh: string, user: User) => Promise<void>
  signOut: () => Promise<void>
  setUser: (user: User) => void
}

const logoutHooks: (() => Promise<void> | void)[] = []
/** Register cleanup to run before logout (e.g. unregister push token, go offline). */
export function onBeforeLogout(fn: () => Promise<void> | void): void {
  logoutHooks.push(fn)
}

export const useAuth = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  bootstrap: async () => {
    set({ status: 'loading' })
    try {
      if (!(await tokens.getRefresh())) {
        set({ status: 'signedOut' })
        return
      }
      await refreshAccessToken()
      const user = await authApi.me()
      set({ status: 'signedIn', user })
    } catch (e) {
      // Network failure keeps the stored session so the user is not logged out offline.
      const code = (e as { code?: string }).code
      if (code === 'NETWORK_ERROR') set({ status: 'offline' })
      else {
        await tokens.clear()
        set({ status: 'signedOut', user: null })
      }
    }
  },
  signIn: async (access, refresh, user) => {
    tokens.setAccess(access)
    await tokens.setRefresh(refresh)
    set({ status: 'signedIn', user })
  },
  signOut: async () => {
    for (const fn of logoutHooks) {
      try {
        await fn()
      } catch {
        /* best effort */
      }
    }
    const refresh = await tokens.getRefresh()
    if (refresh) await authApi.logout(refresh).catch(() => undefined)
    await tokens.clear()
    set({ status: 'signedOut', user: null })
  },
  setUser: (user) => set({ user }),
}))

onSessionExpired(() => useAuth.setState({ status: 'signedOut', user: null }))
