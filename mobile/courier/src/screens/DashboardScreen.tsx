import { useQuery } from '@tanstack/react-query'
import { Badge, Button, Card, colors, Empty, errorMessage, formatMoney, ORDER_STATUS, Row, Screen, spacing, Text } from '@volidam/shared'
import React, { useCallback, useEffect, useState } from 'react'
import { Alert, Switch } from 'react-native'
import { courierApi } from '../api'
import { useCourier } from '../services/courierStore'
import { OfferCard } from './OfferCard'

export function DashboardView({ openOrder }: { openOrder: (id: string) => void }) {
  const { profile, offers, connected, setOnline, removeOffer, pruneOffers, orderVersion, locationError, lastLocationAt } = useCourier()
  const [toggling, setToggling] = useState(false)
  const active = useQuery({ queryKey: ['courier-orders', 'active', orderVersion], queryFn: () => courierApi.orders('active') })
  const today = useQuery({ queryKey: ['courier-stats-today', orderVersion], queryFn: () => { const d = new Date().toISOString().slice(0, 10); return courierApi.statistics(d, d) } })
  useEffect(() => {
    const t = setInterval(pruneOffers, 5000)
    return () => clearInterval(t)
  }, [pruneOffers])

  const toggle = async (v: boolean) => {
    setToggling(true)
    try {
      await setOnline(v)
    } catch (e) {
      Alert.alert('Xatolik', errorMessage(e))
    } finally {
      setToggling(false)
    }
  }
  const gone = useCallback((id: string) => () => removeOffer(id), [removeOffer])
  return (
    <Screen refreshing={active.isRefetching} onRefresh={() => { void active.refetch(); void today.refetch() }}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="subtitle">{profile?.is_online ? 'Onlayn — buyurtma qabul qilyapsiz' : 'Oflayn'}</Text>
          <Switch value={!!profile?.is_online} onValueChange={toggle} disabled={toggling || !profile} testID="online-switch" />
        </Row>
        <Row style={{ marginTop: spacing(1), flexWrap: 'wrap' }}>
          <Badge label={connected ? 'Server bilan aloqa bor' : 'Ulanmoqda…'} tone={connected ? 'success' : 'warning'} />
          {profile?.is_online ? <Badge label={lastLocationAt ? 'GPS yuborilmoqda' : 'GPS kutilmoqda'} tone={lastLocationAt ? 'success' : 'warning'} /> : null}
          {profile ? <Badge label={`${profile.active_orders}/${profile.max_active_orders_effective} faol`} /> : null}
        </Row>
        {locationError ? <Text variant="error">{locationError}</Text> : null}
        {profile?.is_online ? <Text variant="small">Ilova ochiq turganda joylashuvingiz yuboriladi. Fon rejimida kuzatuv hozircha ishlamaydi.</Text> : null}
      </Card>

      {today.data ? (
        <Row>
          <Card style={{ flex: 1 }}><Text variant="small">Bugun yetkazildi</Text><Text variant="title">{today.data.delivered}</Text></Card>
          <Card style={{ flex: 1 }}><Text variant="small">Naqd yig'ildi</Text><Text variant="subtitle">{formatMoney(today.data.cash_collected)}</Text></Card>
        </Row>
      ) : null}

      {offers.length ? <Text variant="subtitle">Yangi takliflar</Text> : null}
      {offers.map((o) => <OfferCard key={o.offer_id} offer={o} onGone={gone(o.offer_id)} onAccepted={(ids) => { removeOffer(o.offer_id); void active.refetch(); if (ids[0]) openOrder(ids[0]) }} />)}

      <Text variant="subtitle">Faol buyurtmalar</Text>
      {active.data?.results.length ? active.data.results.map((o) => (
        <Card key={o.id} onPress={() => openOrder(o.id)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '600' }}>{o.order_number}</Text>
            <Badge label={ORDER_STATUS[o.status] ?? o.status} tone="info" />
          </Row>
          <Text variant="muted" numberOfLines={2}>{o.delivery_address.full_address}</Text>
          <Text variant="small">{o.payment_method === 'CASH' ? `Naqd: ${formatMoney(o.total_amount)}` : "Click — to'langan"}</Text>
        </Card>
      )) : <Empty text={profile?.is_online ? 'Yangi buyurtmalar kutilmoqda…' : "Buyurtma olish uchun onlayn bo'ling"} />}
      {!profile?.is_online && active.data?.results.length ? (
        <Card style={{ backgroundColor: colors.warningSoft }}><Text>Sizda faol buyurtmalar bor. Oflayn bo'lsangiz ham ularni yakunlashingiz kerak.</Text></Card>
      ) : null}
      <Button title="Yangilash" variant="ghost" onPress={() => { void active.refetch(); void useCourier.getState().refreshProfile() }} />
    </Screen>
  )
}
