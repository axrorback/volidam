export type AppKind = 'customer' | 'courier'

export interface AppConfig {
  /** REST base, e.g. https://api.volidam.uz/api/v1 */
  apiUrl: string
  /** WebSocket origin, e.g. wss://api.volidam.uz */
  wsUrl: string
  app: AppKind
}

let current: AppConfig | null = null

/** Each app calls this once at startup with its build-time settings (src/env.ts). */
export function configure(config: AppConfig): void {
  current = { ...config, apiUrl: config.apiUrl.replace(/\/$/, ''), wsUrl: config.wsUrl.replace(/\/$/, '') }
}

export function getConfig(): AppConfig {
  if (!current) throw new Error('Volidam shared config not initialised: call configure() first')
  return current
}
