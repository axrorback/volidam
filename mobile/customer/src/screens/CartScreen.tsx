import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Card, Empty, errorMessage, ErrorView, formatMoney, Loading, Row, Screen, spacing, Text } from '@volidam/shared'
import React from 'react'
import { Alert, Image, View } from 'react-native'
import { cartApi, type Cart } from '../api'

const ISSUE: Record<string, string> = { INSUFFICIENT_STOCK: 'Omborda yetarli emas', PRODUCT_INACTIVE: 'Sotuvda emas' }

export const useCart = () => useQuery({ queryKey: ['cart'], queryFn: cartApi.get })

/** Prices and totals always come from the server; the app never computes what the customer pays. */
export function CartView({ onCheckout }: { onCheckout: () => void }) {
  const qc = useQueryClient()
  const q = useCart()
  const set = (cart: Cart) => qc.setQueryData(['cart'], cart)
  const onError = (e: unknown) => Alert.alert('Xatolik', errorMessage(e))
  const update = useMutation({ mutationFn: ({ id, quantity }: { id: string; quantity: number }) => cartApi.update(id, quantity), onSuccess: set, onError })
  const remove = useMutation({ mutationFn: (id: string) => cartApi.remove(id), onSuccess: set, onError })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const cart = q.data!
  if (!cart.items.length) return <Empty text="Savat bo'sh" />
  const minOrder = cart.issues.includes('MIN_ORDER_AMOUNT')
  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      {cart.items.map((line) => (
        <Card key={line.id}>
          <Row>
            {line.product.image ? <Image source={{ uri: line.product.image }} style={{ width: 56, height: 56 }} resizeMode="contain" /> : null}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>{line.product.name}</Text>
              <Text variant="small">{Number(line.product.volume_liters)} L · {formatMoney(line.unit_price)}</Text>
              {line.issues.map((i) => <Badge key={i} label={ISSUE[i] ?? i} tone="danger" />)}
            </View>
            <Text style={{ fontWeight: '600' }}>{formatMoney(line.line_total)}</Text>
          </Row>
          <Row style={{ marginTop: spacing(2), justifyContent: 'flex-end' }}>
            <Button title="−" variant="secondary" style={{ width: 48 }} onPress={() => (line.quantity > 1 ? update.mutate({ id: line.id, quantity: line.quantity - 1 }) : remove.mutate(line.id))} testID={`dec-${line.product.sku}`} />
            <Text variant="subtitle" style={{ minWidth: 32, textAlign: 'center' }} testID={`qty-${line.product.sku}`}>{line.quantity}</Text>
            <Button title="+" variant="secondary" style={{ width: 48 }} onPress={() => update.mutate({ id: line.id, quantity: line.quantity + 1 })} disabled={line.quantity >= line.available_quantity} />
            <Button title="O'chirish" variant="ghost" onPress={() => remove.mutate(line.id)} />
          </Row>
        </Card>
      ))}
      <Card>
        <Row style={{ justifyContent: 'space-between' }}><Text>Mahsulotlar</Text><Text>{formatMoney(cart.subtotal)}</Text></Row>
        {Number(cart.discount) > 0 ? <Row style={{ justifyContent: 'space-between' }}><Text>Chegirma</Text><Text>−{formatMoney(cart.discount)}</Text></Row> : null}
        <Row style={{ justifyContent: 'space-between' }}><Text>Yetkazish</Text><Text>{Number(cart.delivery_fee) ? formatMoney(cart.delivery_fee) : 'Bepul'}</Text></Row>
        <Row style={{ justifyContent: 'space-between', marginTop: spacing(2) }}><Text variant="subtitle">Jami</Text><Text variant="subtitle" testID="cart-total">{formatMoney(cart.total)}</Text></Row>
      </Card>
      {minOrder ? <Text variant="error">Buyurtma summasi minimal miqdordan kam.</Text> : null}
      <Button title="Rasmiylashtirish" onPress={onCheckout} disabled={!cart.is_valid} testID="checkout" />
    </Screen>
  )
}
