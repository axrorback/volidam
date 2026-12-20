import { useQuery } from '@tanstack/react-query'
import { Button, Card, colors, errorMessage, formatMoney, Loading, PAYMENT_STATUS, Screen, spacing, Text, useSocket } from '@volidam/shared'
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, AppState, Linking } from 'react-native'
import { orderApi } from '../api'
import type { MainProps } from '../navigation'

/**
 * Click payment. The app only opens Click's hosted page; it NEVER decides the
 * payment succeeded. The status shown here is read from the backend, which
 * learns it from Click's signed server-to-server Complete callback. Returning
 * from Click (deep link or app switch) just triggers a re-check.
 */
export function PaymentScreen({ route, navigation }: MainProps<'Payment'>) {
  const { orderId } = route.params
  const [paymentUrl, setPaymentUrl] = useState(route.params.paymentUrl)
  const [opened, setOpened] = useState(false)
  const order = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.detail(orderId),
    refetchInterval: (q) => (q.state.data?.payment_status === 'PAID' || q.state.data?.status === 'CANCELLED' ? false : opened ? 4000 : 15000),
  })
  useSocket(`/ws/orders/${orderId}/tracking/`, (e) => {
    if (e.type === 'payment.succeeded' || e.type === 'order.status' || e.type === 'reconnected') void order.refetch()
  })
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && void order.refetch())
    return () => sub.remove()
  }, [order])

  const status = order.data?.payment_status
  useEffect(() => {
    if (status === 'PAID') navigation.replace('OrderDetail', { id: orderId })
  }, [status, navigation, orderId])

  const openClick = async () => {
    try {
      let url = paymentUrl
      if (!url) {
        url = (await orderApi.clickLink(orderId)).payment_url
        setPaymentUrl(url)
      }
      setOpened(true)
      await Linking.openURL(url)
    } catch (e) {
      Alert.alert("To'lov", errorMessage(e))
    }
  }

  if (order.isLoading) return <Loading />
  const o = order.data
  return (
    <Screen>
      <Text variant="title">Click orqali to'lov</Text>
      {o ? (
        <Card>
          <Text>Buyurtma: {o.order_number}</Text>
          <Text variant="subtitle">{formatMoney(o.total_amount)}</Text>
          <Text variant="muted">Holat: {PAYMENT_STATUS[o.payment_status] ?? o.payment_status}</Text>
        </Card>
      ) : null}
      {o?.status === 'CANCELLED' ? (
        <Card style={{ backgroundColor: colors.dangerSoft }}><Text>To'lov muddati tugagani uchun buyurtma bekor qilindi. Qaytadan buyurtma bering.</Text></Card>
      ) : (
        <>
          <Button title={opened ? "Click sahifasini qayta ochish" : "Click'da to'lash"} onPress={openClick} testID="open-click" />
          {opened ? (
            <Card style={{ alignItems: 'center', gap: spacing(2) }}>
              <ActivityIndicator color={colors.primary} />
              <Text style={{ textAlign: 'center' }}>Click to'lovni tasdiqlashini kutyapmiz. To'lov tasdiqlangach buyurtma avtomatik qabul qilinadi.</Text>
              <Button title="Holatni tekshirish" variant="ghost" onPress={() => order.refetch()} />
            </Card>
          ) : null}
          <Text variant="small">To'lov tasdiqlanmaguncha buyurtma kuryerga berilmaydi. Belgilangan vaqtda to'lanmasa, buyurtma avtomatik bekor qilinadi.</Text>
        </>
      )}
      <Button title="Buyurtmani ko'rish" variant="secondary" onPress={() => navigation.replace('OrderDetail', { id: orderId })} />
    </Screen>
  )
}
