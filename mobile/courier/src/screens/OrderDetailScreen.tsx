import { useQuery } from '@tanstack/react-query'
import { Badge, Button, Card, colors, errorMessage, ErrorView, formatMoney, Loading, ORDER_STATUS, Row, Screen, spacing, Text } from '@volidam/shared'
import React, { useState } from 'react'
import { Alert, Linking, Platform, View } from 'react-native'
import MapView, { Marker } from 'react-native-maps'
import { courierApi, type CourierOrder } from '../api'
import type { MainProps } from '../navigation'
import { useCourier } from '../services/courierStore'

export function openNavigation(lat: number, lng: number) {
  const url = Platform.OS === 'ios' ? `maps://?daddr=${lat},${lng}` : `google.navigation:q=${lat},${lng}`
  Linking.openURL(url).catch(() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`))
}

export function OrderDetailScreen({ route, navigation }: MainProps<'OrderDetail'>) {
  const id = route.params.id
  const version = useCourier((s) => s.orderVersion)
  const q = useQuery({ queryKey: ['courier-order', id, version], queryFn: () => courierApi.order(id) })
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (key: string, fn: () => Promise<CourierOrder | unknown>) => {
    setBusy(key)
    try {
      await fn()
      await q.refetch()
      void useCourier.getState().refreshProfile()
    } catch (e) {
      Alert.alert('Xatolik', errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const o = q.data!
  const addr = o.delivery_address
  const s = o.status
  const cashPending = o.payment_method === 'CASH' && o.payment_status !== 'PAID'
  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="title">{o.order_number}</Text>
        <Badge label={ORDER_STATUS[s] ?? s} tone="info" />
      </Row>
      <View style={{ height: 220, borderRadius: 12, overflow: 'hidden' }}>
        <MapView style={{ flex: 1 }} showsUserLocation initialRegion={{ ...o.destination, latitudeDelta: 0.02, longitudeDelta: 0.02 }}>
          <Marker coordinate={o.destination} title="Mijoz" />
          {o.warehouse ? <Marker coordinate={{ latitude: o.warehouse.latitude, longitude: o.warehouse.longitude }} title={o.warehouse.name} pinColor="green" /> : null}
        </MapView>
      </View>
      <Card>
        <Text variant="small">Manzil</Text>
        <Text style={{ fontWeight: '600' }}>{addr.full_address}</Text>
        <Text variant="small">
          {[addr.entrance && `${addr.entrance}-podyezd`, addr.floor && `${addr.floor}-qavat`, addr.apartment && `${addr.apartment}-xonadon`].filter(Boolean).join(', ')}
        </Text>
        {addr.instructions ? <Text>Izoh: {addr.instructions}</Text> : null}
        {o.notes ? <Text>Buyurtma izohi: {o.notes}</Text> : null}
        <Row style={{ marginTop: spacing(2) }}>
          <Button title="Navigatsiya" variant="secondary" style={{ flex: 1 }} onPress={() => openNavigation(o.destination.latitude, o.destination.longitude)} />
          {o.customer.phone ? <Button title="Qo'ng'iroq" variant="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${o.customer.phone}`)} /> : null}
        </Row>
        <Text variant="small">Mijoz: {o.customer.full_name}</Text>
      </Card>
      <Card>
        {o.items.map((i, idx) => <Text key={idx}>{i.product_name} ({Number(i.volume_liters)} L) × {i.quantity}</Text>)}
        <Row style={{ justifyContent: 'space-between', marginTop: spacing(2) }}>
          <Text variant="subtitle">{o.payment_method === 'CASH' ? 'Naqd olinadi' : 'Click'}</Text>
          <Text variant="subtitle">{formatMoney(o.total_amount)}</Text>
        </Row>
        <Text variant="small">To'lov holati: {o.payment_status === 'PAID' ? "to'langan" : "to'lanmagan"}</Text>
      </Card>
      {o.warehouse?.requires_pickup && s === 'ACCEPTED' ? (
        <Card style={{ backgroundColor: colors.primarySoft }}>
          <Text>Avval mahsulotni omborda oling: {o.warehouse.name}, {o.warehouse.address}</Text>
          <Button title="Omborga navigatsiya" variant="ghost" onPress={() => openNavigation(o.warehouse!.latitude, o.warehouse!.longitude)} />
        </Card>
      ) : null}

      {s === 'ASSIGNED' ? (
        <Row>
          <Button title="Rad etish" variant="secondary" style={{ flex: 1 }} loading={busy === 'reject'} onPress={() => run('reject', () => courierApi.rejectAssignment(id).then(() => navigation.goBack()))} />
          <Button title="Qabul qilish" style={{ flex: 2 }} loading={busy === 'accept'} onPress={() => run('accept', () => courierApi.acceptAssignment(id))} />
        </Row>
      ) : null}
      {s === 'ACCEPTED' ? <Button title="Mahsulotni oldim" loading={busy === 'pickup'} onPress={() => run('pickup', () => courierApi.pickup(id))} testID="pickup" /> : null}
      {s === 'PICKED_UP' ? <Button title="Yo'lga chiqdim" loading={busy === 'start'} onPress={() => run('start', () => courierApi.start(id))} testID="start" /> : null}
      {s === 'ON_THE_WAY' ? (
        <View style={{ gap: spacing(2) }}>
          {cashPending ? (
            <Button
              title={`Naqd ${formatMoney(o.total_amount)} oldim`}
              variant="secondary"
              loading={busy === 'cash'}
              onPress={() => Alert.alert('Naqd pul', `Mijozdan ${formatMoney(o.total_amount)} oldingizmi?`, [
                { text: "Yo'q" },
                { text: 'Ha, oldim', onPress: () => void run('cash', () => courierApi.cashCollected(id, o.total_amount)) },
              ])}
              testID="cash"
            />
          ) : null}
          <Button title="Yetkazildi — rasm olish" disabled={cashPending} onPress={() => navigation.navigate('DeliveryProof', { id })} testID="deliver" />
          <Button title="Yetkazib bo'lmadi" variant="danger" onPress={() => navigation.navigate('FailOrder', { id })} />
        </View>
      ) : null}
      {['ACCEPTED', 'PICKED_UP'].includes(s) ? (
        <Button title="Buyurtmadan voz kechish" variant="ghost" onPress={() => Alert.prompt
          ? Alert.prompt('Sabab', 'Nega voz kechyapsiz?', (reason) => reason && void run('release', () => courierApi.release(id, reason).then(() => navigation.goBack())))
          : Alert.alert('Voz kechish', 'Buyurtma boshqa kuryerga beriladi.', [{ text: "Yo'q" }, { text: 'Ha', onPress: () => void run('release', () => courierApi.release(id, 'Kuryer voz kechdi').then(() => navigation.goBack())) }])} />
      ) : null}
      {o.delivery_review === 'PENDING' ? <Card style={{ backgroundColor: colors.warningSoft }}><Text>Yetkazish isboti administrator tekshiruvida.</Text></Card> : null}
      <Button title="Operatorga yozish" variant="ghost" onPress={() => navigation.navigate('NewConversation', { orderId: o.id, orderNumber: o.order_number })} />
    </Screen>
  )
}
