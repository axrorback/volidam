import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { CompositeScreenProps } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useQuery } from '@tanstack/react-query'
import { Card, ErrorView, Loading, Screen, spacing, Text } from '@volidam/shared'
import React from 'react'
import { FlatList, Image, Linking, Pressable, ScrollView, View } from 'react-native'
import { catalogApi, type Banner, type Product } from '../api'
import { ProductCard } from '../components'
import type { MainStackParams, TabParams } from '../navigation'

type Props = CompositeScreenProps<BottomTabScreenProps<TabParams, 'Home'>, NativeStackScreenProps<MainStackParams>>

export function HomeScreen({ navigation }: Props) {
  const q = useQuery({ queryKey: ['home'], queryFn: catalogApi.home })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const d = q.data!
  const openProduct = (p: Product) => navigation.navigate('Product', { id: p.id })
  const openBanner = (b: Banner) => {
    void catalogApi.bannerClick(b.id)
    if (b.target_type === 'PRODUCT') navigation.navigate('Product', { id: b.target_value })
    else if (b.target_type === 'CATEGORY') navigation.navigate('Catalog', { categoryId: b.target_value, title: b.title })
    else if (b.target_type === 'URL' && b.target_value.startsWith('https://')) void Linking.openURL(b.target_value)
  }
  const section = (title: string, items: Product[]) =>
    items.length ? (
      <View key={title} style={{ gap: spacing(2) }}>
        <Text variant="subtitle">{title}</Text>
        <FlatList horizontal data={items} keyExtractor={(p) => p.id} contentContainerStyle={{ gap: spacing(3) }} showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => <ProductCard product={item} onPress={() => openProduct(item)} />} />
      </View>
    ) : null
  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      {d.banners.length ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing(3) }}>
          {d.banners.map((b) => (
            <Pressable key={b.id} onPress={() => openBanner(b)}>
              {b.image ? <Image source={{ uri: b.image }} style={{ width: 320, height: 140, borderRadius: 12 }} /> : <Card style={{ width: 320, height: 140 }}><Text variant="subtitle">{b.title}</Text><Text>{b.description}</Text></Card>}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <Text variant="subtitle">Kategoriyalar</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
        {d.categories.map((c) => (
          <Card key={c.id} onPress={() => navigation.navigate('Catalog', { categoryId: c.id, title: c.name })} style={{ width: '48%', alignItems: 'center' }}>
            {c.image ? <Image source={{ uri: c.image }} style={{ width: 56, height: 56 }} /> : null}
            <Text style={{ fontWeight: '600', textAlign: 'center' }}>{c.name}</Text>
          </Card>
        ))}
      </View>
      {section('Avval xarid qilganlaringiz', d.recently_purchased)}
      {section('Chegirmalar', d.discounts)}
      {section('Tavsiya etamiz', d.featured)}
      {section('Ommabop', d.popular)}
    </Screen>
  )
}
