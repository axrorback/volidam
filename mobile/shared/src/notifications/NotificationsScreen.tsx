import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import React from 'react'
import { FlatList, View } from 'react-native'
import { api } from '../api/client'
import { useSocket } from '../realtime/useSocket'
import { Button, Card, Empty, ErrorView, Loading, Text } from '../ui/components'
import { formatDateTime } from '../ui/format'
import { colors, spacing } from '../ui/theme'

export interface AppNotification { id: string; type: string; title: string; body: string; data: Record<string, unknown>; is_read: boolean; created_at: string }
interface Page { results: AppNotification[]; next: string | null; page: number }

export const notificationsApi = {
  list: (page: number) => api.get<Page>('/notifications/', { page }),
  unreadCount: () => api.get<{ unread: number }>('/notifications/unread-count/'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read/`),
  readAll: () => api.post('/notifications/read-all/'),
}

export function NotificationsScreen({ onOpen }: { onOpen?: (n: AppNotification) => void }) {
  const qc = useQueryClient()
  const q = useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: ({ pageParam }) => notificationsApi.list(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.next ? last.page + 1 : undefined),
  })
  useSocket('/ws/notifications/', (e) => {
    if (e.type === 'notification.new' || e.type === 'reconnected') {
      void qc.invalidateQueries({ queryKey: ['notifications'] })
      void qc.invalidateQueries({ queryKey: ['notif-count'] })
    }
  })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  const items = q.data?.pages.flatMap((p) => p.results) ?? []
  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing(4), gap: spacing(2) }}
      data={items}
      keyExtractor={(n) => n.id}
      refreshing={q.isRefetching}
      onRefresh={q.refetch}
      onEndReached={() => q.hasNextPage && q.fetchNextPage()}
      ListHeaderComponent={items.some((n) => !n.is_read) ? (
        <Button title="Barchasini o'qilgan deb belgilash" variant="ghost" onPress={async () => { await notificationsApi.readAll(); void q.refetch() }} />
      ) : undefined}
      ListEmptyComponent={<Empty text="Bildirishnomalar yo'q" />}
      renderItem={({ item: n }) => (
        <Card
          onPress={async () => {
            if (!n.is_read) await notificationsApi.markRead(n.id).catch(() => undefined)
            void q.refetch()
            onOpen?.(n)
          }}
          style={!n.is_read ? { borderColor: colors.primary } : undefined}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="subtitle" style={{ flex: 1 }}>{n.title}</Text>
            {!n.is_read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
          </View>
          <Text>{n.body}</Text>
          <Text variant="small">{formatDateTime(n.created_at)}</Text>
        </Card>
      )}
    />
  )
}
