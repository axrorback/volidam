import { useInfiniteQuery } from '@tanstack/react-query'
import { Badge, Card, colors, Empty, ErrorView, formatDateTime, formatMoney, Loading, ORDER_STATUS, Row, spacing, Text } from '@volidam/shared'
import React, { useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'
import { courierApi } from '../api'
import { useCourier } from '../services/courierStore'

type Group = 'active' | 'completed' | 'failed'
const GROUPS: [Group, string][] = [['active', 'Faol'], ['completed', 'Yetkazilgan'], ['failed', 'Muvaffaqiyatsiz']]

export function OrdersView({ openOrder }: { openOrder: (id: string) => void }) {
  const [group, setGroup] = useState<Group>('active')
  const version = useCourier((s) => s.orderVersion)
  const q = useInfiniteQuery({
    queryKey: ['courier-orders', group, version],
    queryFn: ({ pageParam }) => courierApi.orders(group, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.next ? last.page + 1 : undefined),
  })
  const rows = q.data?.pages.flatMap((p) => p.results) ?? []
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Row style={{ padding: spacing(3) }}>
        {GROUPS.map(([g, l]) => (
          <Pressable key={g} onPress={() => setGroup(g)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: group === g ? colors.primary : colors.border }}>
            <Text style={{ color: group === g ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </Row>
      {q.isLoading ? <Loading /> : q.error ? <ErrorView error={q.error} onRetry={q.refetch} /> : (
        <FlatList
          data={rows}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: spacing(3), gap: spacing(2) }}
          refreshing={q.isRefetching}
          onRefresh={q.refetch}
          onEndReached={() => q.hasNextPage && q.fetchNextPage()}
          ListEmptyComponent={<Empty text="Buyurtmalar yo'q" />}
          renderItem={({ item: o }) => (
            <Card onPress={() => openOrder(o.id)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '600' }}>{o.order_number}</Text>
                <Badge label={ORDER_STATUS[o.status] ?? o.status} tone={o.status === 'DELIVERED' ? 'success' : group === 'failed' ? 'danger' : 'info'} />
              </Row>
              <Text variant="muted" numberOfLines={1}>{o.delivery_address.full_address}</Text>
              <Text variant="small">{formatMoney(o.total_amount)} · {formatDateTime(o.delivered_at ?? o.created_at)}</Text>
            </Card>
          )}
        />
      )}
    </View>
  )
}
