import type { Fix } from '@volidam/shared'

export const MAX_PHOTO_AGE_MS = 10 * 60 * 1000
export const POOR_ACCURACY_M = 75

export interface CapturedProof { photo: { uri: string; type?: string; fileName?: string }; capturedAt: number; fix: Fix | null }

/**
 * Client-side pre-checks before uploading delivery proof. The backend repeats
 * every check and makes the final decision (VERIFIED / WARNING / CRITICAL).
 */
export function validateProof(p: CapturedProof | null, now = Date.now()): { ok: boolean; problems: string[]; warnings: string[] } {
  const problems: string[] = []
  const warnings: string[] = []
  if (!p?.photo?.uri) problems.push('Kamera orqali rasm oling.')
  if (!p?.fix) problems.push("GPS joylashuv aniqlanmadi. GPS ni yoqing va qayta urinib ko'ring.")
  if (p && now - p.capturedAt > MAX_PHOTO_AGE_MS) problems.push('Rasm eskirgan. Yangi rasm oling.')
  if (p?.fix?.accuracy != null && p.fix.accuracy > POOR_ACCURACY_M) warnings.push(`GPS aniqligi past (±${Math.round(p.fix.accuracy)} m). Imkon bo'lsa ochiq joyda qayta oling.`)
  return { ok: problems.length === 0, problems, warnings }
}
