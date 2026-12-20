import { useQuery } from '@tanstack/react-query'
import { Badge, Button, ErrorView, Loading, Row, Screen, spacing, Text } from '@volidam/shared'
import React, { useState } from 'react'
import { Image, ScrollView, View } from 'react-native'
import { catalogApi } from '../api'
import { Price, useAddToCart } from '../components'
import type { MainProps } from '../navigation'

export function ProductScreen({ route, navigation }: MainProps<'Product'>) {
  const q = useQuery({ queryKey: ['product', route.params.id], queryFn: () => catalogApi.product(route.params.id) })
  const [qty, setQty] = useState(1)
  const add = useAddToCart()
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const p = q.data!
  const images = [p.image, ...p.images.map((i) => i.image)].filter(Boolean) as string[]
  const max = Math.min(p.available_quantity, 50)
  return (
    <Screen>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
        {images.map((uri) => <Image key={uri} source={{ uri }} style={{ width: 340, height: 260 }} resizeMode="contain" />)}
      </ScrollView>
      <Text variant="title">{p.name}</Text>
      <Row>
        <Badge label={`${Number(p.volume_liters)} L`} tone="info" />
        <Badge label={p.category.name} />
        {p.is_available ? <Badge label={`Mavjud: ${p.available_quantity}`} tone="success" /> : <Badge label="Mavjud emas" tone="danger" />}
      </Row>
      <Price product={p} />
      {p.description ? <Text>{p.description}</Text> : null}
      {p.is_available ? (
        <View style={{ gap: spacing(3) }}>
          <Row style={{ justifyContent: 'center' }}>
            <Button title="−" variant="secondary" onPress={() => setQty((x) => Math.max(1, x - 1))} style={{ width: 56 }} />
            <Text variant="title" style={{ minWidth: 48, textAlign: 'center' }}>{qty}</Text>
            <Button title="+" variant="secondary" onPress={() => setQty((x) => Math.min(max, x + 1))} style={{ width: 56 }} />
          </Row>
          <Button
            title="Savatga qo'shish"
            loading={add.isPending}
            onPress={() => add.mutate({ productId: p.id, quantity: qty }, { onSuccess: () => navigation.goBack() })}
            testID="add-to-cart"
          />
        </View>
      ) : null}
    </Screen>
  )
}
