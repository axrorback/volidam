import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Card, colors, errorMessage, formatMoney, Row, spacing, Text } from '@volidam/shared'
import React from 'react'
import { Alert, Image, View } from 'react-native'
import { cartApi, type Product } from './api'

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity?: number }) => cartApi.add(productId, quantity ?? 1),
    onSuccess: (cart) => qc.setQueryData(['cart'], cart),
    onError: (e) => Alert.alert('Xatolik', errorMessage(e)),
  })
}

export function Price({ product }: { product: Pick<Product, 'price' | 'discount_price' | 'effective_price' | 'discount_percent'> }) {
  return (
    <Row>
      <Text variant="subtitle">{formatMoney(product.effective_price)}</Text>
      {product.discount_price ? <Text variant="small" style={{ textDecorationLine: 'line-through' }}>{formatMoney(product.price)}</Text> : null}
      {product.discount_percent ? <Badge label={`-${product.discount_percent}%`} tone="danger" /> : null}
    </Row>
  )
}

export function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const add = useAddToCart()
  return (
    <Card onPress={onPress} style={{ width: 170, gap: spacing(1) }}>
      {product.image ? <Image source={{ uri: product.image }} style={{ width: '100%', height: 110, borderRadius: 8 }} resizeMode="contain" /> : <View style={{ height: 110, borderRadius: 8, backgroundColor: colors.primarySoft }} />}
      <Text numberOfLines={2} style={{ fontWeight: '600' }}>{product.name}</Text>
      <Text variant="small">{Number(product.volume_liters)} L</Text>
      <Price product={product} />
      {product.is_available ? (
        <Button title="Savatga" variant="secondary" loading={add.isPending} onPress={() => add.mutate({ productId: product.id })} />
      ) : (
        <Badge label="Mavjud emas" tone="danger" />
      )}
    </Card>
  )
}
