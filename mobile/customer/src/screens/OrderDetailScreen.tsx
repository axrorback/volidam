import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Badge, Button, Card, colors, errorMessage, ErrorView, formatDateTime, formatMoney, formatTime, Loading, ORDER_STATUS, PAYMENT_STATUS, Row, Screen, spacing, Text, useSocket,
} from '@volidam/shared'
import React, { useState } from 'react'
import { Alert, Linking, View } from 'react-native'
import MapView, { Marker } from 'react-native-maps'
import { orderApi, type Tracking } from '../api'
import type { MainProps } from '../navigation'
import { statusTone } from './OrdersScreen'

const CANCELLABLE = ['PENDING_PAYMENT', 'CONFIRMED', 'PREPARING', 'READY_FOR_DISPATCH']

export function OrderDetailScreen({ route, navigation }: MainProps<'OrderDetail'>) {
  const id = route.params.id
  const qc = useQueryClient()
  const order = useQuery({ queryKey: ['order', id], queryFn: () => orderApi.detail(id) })
  const tracking = useQuery({ queryKey: ['tracking', id], queryFn: () => orderApi.tracking(id) })
  const [courierPos, setCourierPos] = useState<{ latitude: number; longitude: number } | null>(null)

  const { connected } = useSocket(tracking.data?.is_active === false ? null : `/ws/orders/${id}/tracking/`, (e) => {
    if (e.type === 'courier.location') {
      const p = e.payload as { latitude: number; longitude: number }
      setCourierPos({ latitude: p.latitude, longitude: p.longitude })
    } else if (e.type === 'tracking.snapshot') {
      qc.setQueryData(['tracking', id], e.payload as Tracking)
    } else if (e.type === 'order.status' || e.type === 'payment.succeeded' || e.type === 'reconnected') {
      void order.refetch()
      void tracking.refetch()
      void qc.invalidateQueries({ queryKey: ['orders'] })
    }
  })

  const cancel = useMutation({
    mutationFn: (reason: string) => orderApi.cancel(id, reason),
    onSuccess: () => {
      void order.refetch()
      void tracking.refetch()
      void qc.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (e) => Alert.alert('Bekor qilinmadi', errorMessage(e)),
  })

  if (order.isLoading) return <Loading />
  if (order.error) return <ErrorView error={order.error} onRetry={order.refetch} />
  const o = order.data!
  const t = tracking.data
  const courierLoc = courierPos ?? t?.courier?.location ?? null
  const dest = o.delivery_point
  return (
    <Screen refreshing={order.isRefetching} onRefresh={() => { void order.refetch(); void tracking.refetch() }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="title">{o.order_number}</Text>
        <Badge label={ORDER_STATUS[o.status] ?? o.status} tone={statusTone(o.status)} />
      </Row>
      {t?.is_active ? <Text variant="small">{connected ? '● Jonli kuzatuv' : 'Ulanmoqda…'}</Text> : null}

      {o.status === 'PENDING_PAYMENT' && o.payment_method === 'CLICK' ? (
        <Button title="To'lovni yakunlash" onPress={() => navigation.navigate('Payment', { orderId: o.id })} />
      ) : null}

      {t?.is_active && dest ? (
        <View style={{ height: 240, borderRadius: 12, overflow: 'hidden' }}>
          <MapView style={{ flex: 1 }} initialRegion={{ ...dest, latitudeDelta: 0.03, longitudeDelta: 0.03 }}>
            <Marker coordinate={dest} title="Manzil" pinColor="red" />
            {courierLoc ? <Marker coordinate={courierLoc} title="Kuryer" pinColor="blue" /> : null}
          </MapView>
        </View>
      ) : null}

      {o.courier ? (
        <Card>
          <Text variant="small">Kuryer</Text>
          <Text variant="subtitle">{o.courier.full_name}</Text>
          {t?.courier?.phone ? <Button title="Qo'ng'iroq qilish" variant="secondary" onPress={() => Linking.openURL(`tel:${t.courier!.phone}`)} /> : null}
        </Card>
      ) : null}

      {t ? (
        <Card>
          {t.timeline.map((s) => (
            <Row key={s.status} style={{ paddingVertical: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.reached_at ? colors.success : colors.border }} />
              <Text style={{ flex: 1, color: s.reached_at ? colors.text : colors.muted }}>{ORDER_STATUS[s.status] ?? s.status}</Text>
              <Text variant="small">{formatTime(s.reached_at)}</Text>
            </Row>
          ))}
        </Card>
      ) : null}

      <Card>
        {o.items.map((i) => (
          <Row key={i.id} style={{ justifyContent: 'space-between' }}>
            <Text style={{ flex: 1 }}>{i.product_name} × {i.quantity}</Text>
            <Text>{formatMoney(i.total_price)}</Text>
          </Row>
        ))}
        <Row style={{ justifyContent: 'space-between', marginTop: spacing(2) }}><Text>Yetkazish</Text><Text>{formatMoney(o.delivery_fee)}</Text></Row>
        <Row style={{ justifyContent: 'space-between' }}><Text variant="subtitle">Jami</Text><Text variant="subtitle">{formatMoney(o.total_amount)}</Text></Row>
        <Text variant="small">{o.payment_method === 'CASH' ? 'Naqd' : 'Click'} · {PAYMENT_STATUS[o.payment_status] ?? o.payment_status}</Text>
      </Card>
      <Card>
        <Text variant="small">Manzil</Text>
        <Text>{o.delivery_address.full_address}</Text>
        <Text variant="small">Yaratilgan: {formatDateTime(o.created_at)}</Text>
        {o.cancel_reason ? <Text variant="error">Bekor qilish sababi: {o.cancel_reason}</Text> : null}
      </Card>
      {CANCELLABLE.includes(o.status) ? (
        <Button title="Buyurtmani bekor qilish" variant="danger" loading={cancel.isPending}
          onPress={() => Alert.alert('Buyurtmani bekor qilasizmi?', '', [{ text: "Yo'q" }, { text: 'Ha', style: 'destructive', onPress: () => cancel.mutate('Mijoz bekor qildi') }])} />
      ) : null}
      <Button title="Yordam kerakmi? Operatorga yozing" variant="ghost" onPress={() => navigation.navigate('NewConversation', { orderId: o.id, orderNumber: o.order_number })} />
    </Screen>
  )
}
