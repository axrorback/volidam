import { useInfiniteQuery } from '@tanstack/react-query'
import { Badge, Card, colors, Empty, ErrorView, formatDateTime, formatMoney, Loading, ORDER_STATUS, Row, spacing, Text } from '@volidam/shared'
import React from 'react'
import { FlatList } from 'react-native'
import { orderApi } from '../api'

export const statusTone = (s: string) =>
  s === 'DELIVERED' ? 'success' : ['CANCELLED', 'FAILED_DELIVERY', 'RETURNED'].includes(s) ? 'danger' : s === 'PENDING_PAYMENT' ? 'warning' : 'info'

export function OrdersView({ onOpen }: { onOpen: (id: string) => void }) {
  const q = useInfiniteQuery({
    queryKey: ['orders'],
    queryFn: ({ pageParam }) => orderApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.next ? last.page + 1 : undefined),
  })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const orders = q.data?.pages.flatMap((p) => p.results) ?? []
  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing(4), gap: spacing(3) }}
      data={orders}
      keyExtractor={(o) => o.id}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      onEndReached={() => q.hasNextPage && q.fetchNextPage()}
      ListEmptyComponent={<Empty text="Buyurtmalar hali yo'q" />}
      renderItem={({ item: o }) => (
        <Card onPress={() => onOpen(o.id)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{o.order_number}</Text>
            <Text style={{ fontWeight: '600' }}>{formatMoney(o.total_amount)}</Text>
          </Row>
          <Row style={{ marginTop: spacing(1) }}>
            <Badge label={ORDER_STATUS[o.status] ?? o.status} tone={statusTone(o.status)} />
            <Text variant="small">{o.item_count} dona · {o.payment_method === 'CASH' ? 'Naqd' : 'Click'}</Text>
          </Row>
          <Text variant="small">{formatDateTime(o.created_at)}</Text>
        </Card>
      )}
    />
  )
}
