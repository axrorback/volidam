import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Badge, Button, Card, colors, errorMessage, formatDistance, formatMoney, getCurrentFix, Input, Loading, Row, Screen, spacing, Text, type Fix,
} from '@volidam/shared'
import React, { useEffect, useRef, useState } from 'react'
import { Alert, Pressable, View } from 'react-native'
import { newIdempotencyKey, orderApi } from '../api'
import type { MainProps } from '../navigation'
import { addressLine, TITLE_LABEL, useAddresses } from './AddressesScreen'

export function CheckoutScreen({ navigation }: MainProps<'Checkout'>) {
  const qc = useQueryClient()
  const addresses = useAddresses()
  const [addressId, setAddressId] = useState<string | null>(null)
  const [method, setMethod] = useState<'CASH' | 'CLICK'>('CASH')
  const [confirmed, setConfirmed] = useState(false)
  const [notes, setNotes] = useState('')
  const [fix, setFix] = useState<Fix | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // One key per checkout attempt: retries after a timeout reuse it, so no duplicate order is possible.
  const idemKey = useRef(newIdempotencyKey())

  useEffect(() => {
    if (!addressId && addresses.data?.length) setAddressId((addresses.data.find((a) => a.is_default) ?? addresses.data[0]).id)
  }, [addresses.data, addressId])
  useEffect(() => {
    getCurrentFix({ maxAgeMs: 60000, timeoutMs: 10000 }).then(setFix, () => setFix(null))
  }, [])
  useEffect(() => setConfirmed(false), [addressId])

  const preview = useQuery({
    queryKey: ['checkout-preview', addressId, fix?.latitude, fix?.longitude],
    queryFn: () => orderApi.preview({ address_id: addressId!, current_latitude: fix?.latitude ?? null, current_longitude: fix?.longitude ?? null }),
    enabled: !!addressId,
  })

  const placeOrder = async () => {
    if (!addressId) return
    setSubmitting(true)
    try {
      const order = await orderApi.checkout(
        { address_id: addressId, payment_method: method, address_confirmed: confirmed, notes, current_latitude: fix?.latitude ?? null, current_longitude: fix?.longitude ?? null },
        idemKey.current,
      )
      idemKey.current = newIdempotencyKey()
      void qc.invalidateQueries({ queryKey: ['cart'] })
      void qc.invalidateQueries({ queryKey: ['orders'] })
      if (order.payment_method === 'CLICK') {
        const url = order.click && 'payment_url' in order.click ? order.click.payment_url : undefined
        navigation.replace('Payment', { orderId: order.id, paymentUrl: url })
      } else {
        navigation.replace('OrderDetail', { id: order.id })
      }
    } catch (e) {
      Alert.alert('Buyurtma berilmadi', errorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  if (addresses.isLoading) return <Loading />
  if (!addresses.data?.length) {
    return (
      <Screen>
        <Text>Avval yetkazish manzilini qo'shing.</Text>
        <Button title="Manzil qo'shish" onPress={() => navigation.navigate('AddressForm')} />
      </Screen>
    )
  }
  const summary = preview.data?.summary
  const far = preview.data?.distance_from_current_m != null && preview.data.distance_from_current_m > 500
  return (
    <Screen>
      <Text variant="subtitle">Yetkazish manzili</Text>
      {addresses.data.map((a) => (
        <Card key={a.id} onPress={() => setAddressId(a.id)} style={addressId === a.id ? { borderColor: colors.primary, borderWidth: 2 } : undefined}>
          <Text style={{ fontWeight: '600' }}>{TITLE_LABEL[a.title]}</Text>
          <Text variant="muted">{addressLine(a)}</Text>
        </Card>
      ))}
      <Button title="Boshqa manzil qo'shish" variant="ghost" onPress={() => navigation.navigate('AddressForm')} />
      {far ? (
        <Card style={{ backgroundColor: colors.warningSoft }}>
          <Text>Siz hozir tanlangan manzildan {formatDistance(preview.data!.distance_from_current_m)} uzoqdasiz. Manzil to'g'riligini tekshiring.</Text>
        </Card>
      ) : null}
      <Pressable onPress={() => setConfirmed((v) => !v)} style={{ flexDirection: 'row', gap: spacing(2), alignItems: 'center' }} testID="confirm-address">
        <View style={{ width: 22, height: 22, borderRadius: 4, borderWidth: 2, borderColor: colors.primary, backgroundColor: confirmed ? colors.primary : '#fff' }} />
        <Text style={{ flex: 1 }}>Manzil va xaritadagi nuqta to'g'ri ekanini tasdiqlayman</Text>
      </Pressable>

      <Text variant="subtitle">To'lov usuli</Text>
      <Row>
        {(['CASH', 'CLICK'] as const).map((m) => (
          <Card key={m} onPress={() => setMethod(m)} style={[{ flex: 1, alignItems: 'center' }, method === m ? { borderColor: colors.primary, borderWidth: 2 } : null]}>
            <Text style={{ fontWeight: '600' }}>{m === 'CASH' ? 'Naqd' : 'Click'}</Text>
            <Text variant="small">{m === 'CASH' ? 'Kuryerga topshirasiz' : "Onlayn to'lov"}</Text>
          </Card>
        ))}
      </Row>
      <Input label="Izoh (ixtiyoriy)" value={notes} onChangeText={setNotes} maxLength={500} />

      <Card>
        {preview.isLoading || !summary ? <Loading /> : (
          <>
            <Row style={{ justifyContent: 'space-between' }}><Text>Mahsulotlar ({summary.item_count})</Text><Text>{formatMoney(summary.subtotal)}</Text></Row>
            {Number(summary.discount) > 0 ? <Row style={{ justifyContent: 'space-between' }}><Text>Chegirma</Text><Text>−{formatMoney(summary.discount)}</Text></Row> : null}
            <Row style={{ justifyContent: 'space-between' }}><Text>Yetkazish</Text><Text>{Number(summary.delivery_fee) ? formatMoney(summary.delivery_fee) : 'Bepul'}</Text></Row>
            <Row style={{ justifyContent: 'space-between', marginTop: spacing(2) }}><Text variant="subtitle">Jami</Text><Text variant="subtitle">{formatMoney(summary.total)}</Text></Row>
            {!summary.is_valid ? <Badge label="Savatda muammo bor — savatni tekshiring" tone="danger" /> : null}
          </>
        )}
      </Card>
      {preview.error ? <Text variant="error">{errorMessage(preview.error)}</Text> : null}
      <Button title="Buyurtma berish" onPress={placeOrder} loading={submitting} disabled={!confirmed || !summary?.is_valid} testID="place-order" />
    </Screen>
  )
}
