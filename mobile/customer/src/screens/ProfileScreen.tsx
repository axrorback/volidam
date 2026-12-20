import { useMutation, useQuery } from '@tanstack/react-query'
import { api, Button, Card, errorMessage, formatMoney, Input, Row, Screen, Text, useAuth, type User } from '@volidam/shared'
import React, { useState } from 'react'
import { Alert } from 'react-native'

export function ProfileView({ go }: { go: (screen: 'Addresses' | 'Notifications' | 'Support') => void }) {
  const { user, signOut, setUser } = useAuth()
  const [name, setName] = useState(user?.full_name ?? '')
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api.get<{ membership_days: number; completed_orders: number; total_spent: string }>('/customers/me/') })
  const unread = useQuery({ queryKey: ['notif-count'], queryFn: () => api.get<{ unread: number }>('/notifications/unread-count/') })
  const save = useMutation({
    mutationFn: () => api.patch<User>('/customers/me/', { full_name: name.trim() }),
    onSuccess: (u) => { setUser({ ...user!, ...u }); Alert.alert('Saqlandi') },
    onError: (e) => Alert.alert('Xatolik', errorMessage(e)),
  })
  return (
    <Screen>
      <Card>
        <Text variant="small">Telefon</Text>
        <Text variant="subtitle">{user?.phone}</Text>
        {profile.data ? (
          <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
            <Text variant="small">{profile.data.membership_days} kun biz bilan</Text>
            <Text variant="small">{profile.data.completed_orders} ta buyurtma</Text>
            <Text variant="small">{formatMoney(profile.data.total_spent)}</Text>
          </Row>
        ) : null}
      </Card>
      <Input label="Ism" value={name} onChangeText={setName} />
      <Button title="Saqlash" variant="secondary" onPress={() => save.mutate()} loading={save.isPending} disabled={name.trim().length < 2 || name.trim() === user?.full_name} />
      <Button title="Manzillarim" variant="secondary" onPress={() => go('Addresses')} />
      <Button title={`Bildirishnomalar${unread.data?.unread ? ` (${unread.data.unread})` : ''}`} variant="secondary" onPress={() => go('Notifications')} />
      <Button title="Qo'llab-quvvatlash (chat)" variant="secondary" onPress={() => go('Support')} />
      <Button title="Chiqish" variant="danger" onPress={() => Alert.alert('Chiqasizmi?', '', [{ text: "Yo'q" }, { text: 'Ha', onPress: () => void signOut() }])} />
    </Screen>
  )
}
