import { Badge, Button, Card, colors, errorMessage, formatDistance, formatMoney, Row, spacing, Text } from '@volidam/shared'
import React, { useEffect, useState } from 'react'
import { Alert, View } from 'react-native'
import { courierApi, type Offer } from '../api'
import { secondsLeft } from '../services/offers'

export function OfferCard({ offer, onAccepted, onGone }: { offer: Offer; onAccepted: (orderIds: string[]) => void; onGone: () => void }) {
  const [left, setLeft] = useState(secondsLeft(offer))
  const [busy, setBusy] = useState<'accept' | 'reject' | null>(null)
  useEffect(() => {
    const t = setInterval(() => {
      const s = secondsLeft(offer)
      setLeft(s)
      if (s <= 0) onGone()
    }, 1000)
    return () => clearInterval(t)
  }, [offer, onGone])

  const accept = async () => {
    setBusy('accept')
    try {
      const res = await courierApi.acceptOffer(offer.offer_id)
      onAccepted(res.orders.map((o) => o.id))
    } catch (e) {
      Alert.alert('Qabul qilinmadi', errorMessage(e))
      onGone()
    } finally {
      setBusy(null)
    }
  }
  const reject = async () => {
    setBusy('reject')
    await courierApi.rejectOffer(offer.offer_id).catch(() => undefined)
    setBusy(null)
    onGone()
  }
  const cash = offer.orders.filter((o) => o.payment_method === 'CASH').reduce((s, o) => s + Number(o.total_amount), 0)
  return (
    <Card style={{ borderColor: colors.primary, borderWidth: 2, gap: spacing(2) }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="subtitle">{offer.title}</Text>
        <Badge label={`${left} s`} tone={left <= 10 ? 'danger' : 'warning'} />
      </Row>
      {offer.kind === 'ASSIGNMENT' ? <Badge label="Administrator biriktirdi" tone="info" /> : null}
      {offer.orders.map((o) => (
        <View key={o.order_id} style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing(2) }}>
          <Text style={{ fontWeight: '600' }}>{offer.is_batch ? `${o.sequence}. ` : ''}{o.address}</Text>
          <Text variant="small">{o.item_count} dona · {Number(o.volume_liters)} L · {o.payment_method === 'CASH' ? `Naqd ${formatMoney(o.total_amount)}` : "Click (to'langan)"}</Text>
        </View>
      ))}
      <Text variant="small">
        Sizdan: {formatDistance(offer.distance_m)}{offer.route_km != null ? ` · marshrut ${offer.route_km.toFixed(1)} km` : ''}{offer.estimated_minutes != null ? ` · ~${Math.round(offer.estimated_minutes)} daq` : ''}
        {cash ? ` · yig'iladigan naqd: ${formatMoney(cash)}` : ''}
      </Text>
      <Row>
        <Button title="Rad etish" variant="secondary" onPress={reject} loading={busy === 'reject'} disabled={!!busy} style={{ flex: 1 }} />
        <Button title="Qabul qilish" onPress={accept} loading={busy === 'accept'} disabled={!!busy || left <= 0} style={{ flex: 2 }} testID="accept-offer" />
      </Row>
    </Card>
  )
}
