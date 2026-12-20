import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { colors, Empty, ErrorView, Input, Loading, spacing, Text } from '@volidam/shared'
import React, { useEffect, useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'
import { catalogApi } from '../api'
import { ProductCard } from '../components'

const SORTS: [string, string][] = [['', 'Standart'], ['price', 'Arzonroq'], ['-price', 'Qimmatroq'], ['volume_liters', 'Hajm ↑']]

export function CatalogView({ initialCategory, onOpenProduct }: { initialCategory?: string; onOpenProduct: (id: string) => void }) {
  const [category, setCategory] = useState(initialCategory ?? '')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [ordering, setOrdering] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])
  const cats = useQuery({ queryKey: ['categories'], queryFn: catalogApi.categories })
  const q = useInfiniteQuery({
    queryKey: ['products', category, debounced, ordering],
    queryFn: ({ pageParam }) => catalogApi.products({ category: category || undefined, search: debounced || undefined, ordering: ordering || undefined, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.next ? last.page + 1 : undefined),
  })
  const products = q.data?.pages.flatMap((p) => p.results) ?? []
  const chip = (active: boolean) => ({ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: active ? colors.primary : colors.border })
  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing(4), gap: spacing(3) }}
      columnWrapperStyle={{ gap: spacing(3) }}
      numColumns={2}
      data={products}
      keyExtractor={(p) => p.id}
      onEndReached={() => q.hasNextPage && q.fetchNextPage()}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      ListHeaderComponent={
        <View style={{ gap: spacing(2) }}>
          <Input placeholder="Qidirish: 19 L, Hydrolife…" value={search} onChangeText={setSearch} testID="search" />
          <FlatList horizontal showsHorizontalScrollIndicator={false} data={[{ id: '', name: 'Hammasi' }, ...(cats.data ?? [])]} keyExtractor={(c) => c.id || 'all'}
            contentContainerStyle={{ gap: spacing(2) }}
            renderItem={({ item }) => <Pressable onPress={() => setCategory(item.id)} style={chip(category === item.id)}><Text style={{ color: category === item.id ? '#fff' : colors.text }}>{item.name}</Text></Pressable>} />
          <View style={{ flexDirection: 'row', gap: spacing(2) }}>
            {SORTS.map(([v, l]) => <Pressable key={v} onPress={() => setOrdering(v)} style={chip(ordering === v)}><Text variant="small" style={{ color: ordering === v ? '#fff' : colors.text }}>{l}</Text></Pressable>)}
          </View>
        </View>
      }
      ListEmptyComponent={q.isLoading ? <Loading /> : q.error ? <ErrorView error={q.error} onRetry={q.refetch} /> : <Empty text="Mahsulot topilmadi" />}
      renderItem={({ item }) => <ProductCard product={item} onPress={() => onOpenProduct(item.id)} />}
    />
  )
}
