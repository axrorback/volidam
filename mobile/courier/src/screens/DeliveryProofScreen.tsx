import { useQueryClient } from '@tanstack/react-query'
import { Button, Card, colors, errorMessage, formatDistance, getCurrentFix, Input, Screen, spacing, Text } from '@volidam/shared'
import React, { useState } from 'react'
import { Alert, Image } from 'react-native'
import { launchCamera } from 'react-native-image-picker'
import { courierApi, type Verification } from '../api'
import type { MainProps } from '../navigation'
import { validateProof, type CapturedProof } from '../services/proof'
import { useCourier } from '../services/courierStore'

const RESULT: Record<Verification['result'], string> = {
  VERIFIED: 'Yetkazish tasdiqlandi.',
  WARNING: "Yetkazildi, lekin manzildan biroz uzoqda. Administrator ko'rib chiqishi mumkin.",
  LOW_ACCURACY: 'Yetkazildi. GPS aniqligi past edi.',
  CRITICAL: 'Siz manzildan juda uzoqdasiz. Yetkazish administrator tekshiruviga yuborildi.',
}

/**
 * Delivery proof: photo from the camera (gallery is not offered) + a fresh
 * GPS fix taken right after the shot. The server computes the distance to
 * the order's pin and decides; the app never claims verification itself.
 */
export function DeliveryProofScreen({ route, navigation }: MainProps<'DeliveryProof'>) {
  const id = route.params.id
  const qc = useQueryClient()
  const [proof, setProof] = useState<CapturedProof | null>(null)
  const [note, setNote] = useState('')
  const [capturing, setCapturing] = useState(false)
  const [sending, setSending] = useState(false)

  const capture = async () => {
    setCapturing(true)
    try {
      const res = await launchCamera({ mediaType: 'photo', cameraType: 'back', quality: 0.7, maxWidth: 1600, maxHeight: 1600, saveToPhotos: false, includeExtra: false })
      if (res.didCancel) return
      const asset = res.assets?.[0]
      if (!asset?.uri) throw new Error(res.errorMessage ?? 'Kamera xatosi')
      const capturedAt = Date.now()
      let fix = null
      try {
        fix = await getCurrentFix({ maxAgeMs: 15000, timeoutMs: 20000 })
      } catch (e) {
        Alert.alert('GPS', errorMessage(e))
      }
      setProof({ photo: { uri: asset.uri, type: asset.type, fileName: asset.fileName }, capturedAt, fix })
    } catch (e) {
      Alert.alert('Kamera', errorMessage(e))
    } finally {
      setCapturing(false)
    }
  }

  const check = validateProof(proof)
  const submit = async () => {
    if (!proof?.fix || !check.ok) return
    setSending(true)
    try {
      const res = await courierApi.complete(id, {
        photo: proof.photo, latitude: proof.fix.latitude, longitude: proof.fix.longitude, accuracy: proof.fix.accuracy,
        captured_at: new Date(proof.capturedAt).toISOString(), note,
      })
      void qc.invalidateQueries({ queryKey: ['courier-orders'] })
      void useCourier.getState().refreshProfile()
      Alert.alert(res.verification.result === 'VERIFIED' ? 'Rahmat!' : 'Diqqat', `${RESULT[res.verification.result]}\nMasofa: ${formatDistance(res.verification.distance_m)}`)
      navigation.popToTop()
    } catch (e) {
      Alert.alert('Yuborilmadi', errorMessage(e))
    } finally {
      setSending(false)
    }
  }

  return (
    <Screen>
      <Text>Buyurtmani mijozga topshirgach, eshik oldida yoki mahsulot bilan rasm oling. Rasm va GPS bir vaqtda yuboriladi.</Text>
      {proof ? <Image source={{ uri: proof.photo.uri }} style={{ width: '100%', height: 280, borderRadius: 12 }} resizeMode="cover" /> : null}
      <Button title={proof ? 'Qayta rasm olish' : 'Kamerani ochish'} variant={proof ? 'secondary' : 'primary'} onPress={capture} loading={capturing} testID="capture" />
      {proof?.fix ? <Text variant="small">GPS: {proof.fix.latitude.toFixed(6)}, {proof.fix.longitude.toFixed(6)} (±{Math.round(proof.fix.accuracy ?? 0)} m)</Text> : null}
      {proof ? check.problems.map((p) => <Text key={p} variant="error">{p}</Text>) : null}
      {check.warnings.map((w) => <Card key={w} style={{ backgroundColor: colors.warningSoft }}><Text>{w}</Text></Card>)}
      <Input label="Izoh (ixtiyoriy)" value={note} onChangeText={setNote} maxLength={500} />
      <Button title="Yetkazildi deb yuborish" onPress={submit} loading={sending} disabled={!check.ok} testID="submit-proof" style={{ marginTop: spacing(2) }} />
    </Screen>
  )
}
