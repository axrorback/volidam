import { Button, Card, colors, errorMessage, Input, Screen, Text } from '@volidam/shared'
import React, { useState } from 'react'
import { Alert } from 'react-native'
import { courierApi, type FailReason } from '../api'
import type { MainProps } from '../navigation'
import { useCourier } from '../services/courierStore'

const REASONS: [FailReason, string][] = [
  ['CUSTOMER_NO_ANSWER', "Mijoz javob bermadi"],
  ['CUSTOMER_NOT_FOUND', 'Mijoz topilmadi'],
  ['CUSTOMER_REFUSED', 'Mijoz qabul qilmadi'],
  ['ADDRESS_INCORRECT', "Manzil noto'g'ri"],
  ['OTHER', 'Boshqa sabab'],
]

export function FailOrderScreen({ route, navigation }: MainProps<'FailOrder'>) {
  const [reason, setReason] = useState<FailReason | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!reason) return
    setBusy(true)
    try {
      await courierApi.fail(route.params.id, reason, note)
      void useCourier.getState().refreshProfile()
      navigation.popToTop()
    } catch (e) {
      Alert.alert('Xatolik', errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Screen>
      <Text variant="subtitle">Nima uchun yetkazib bo'lmadi?</Text>
      {REASONS.map(([v, l]) => (
        <Card key={v} onPress={() => setReason(v)} style={reason === v ? { borderColor: colors.primary, borderWidth: 2 } : undefined}><Text>{l}</Text></Card>
      ))}
      <Input label="Izoh" value={note} onChangeText={setNote} multiline maxLength={500} />
      <Text variant="small">Mahsulotni omborga qaytarishingiz kerak bo'ladi. Administrator xabardor qilinadi.</Text>
      <Button title="Tasdiqlash" variant="danger" onPress={submit} loading={busy} disabled={!reason || (reason === 'OTHER' && !note.trim())} />
    </Screen>
  )
}
