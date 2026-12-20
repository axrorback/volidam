import { useQuery } from '@tanstack/react-query'
import { Button, Card, formatDateTime, formatDuration, formatMoney, Row, Screen, Text, useAuth } from '@volidam/shared'
import React from 'react'
import { Alert } from 'react-native'
import { courierApi } from '../api'
import { useCourier } from '../services/courierStore'

export function ProfileView({ go }: { go: (s: 'Notifications' | 'Support') => void }) {
  const { user, signOut } = useAuth()
  const profile = useCourier((s) => s.profile)
  const stats = useQuery({ queryKey: ['courier-stats'], queryFn: () => courierApi.statistics() })
  const shift = useQuery({ queryKey: ['courier-shift'], queryFn: courierApi.shift })
  const s = stats.data
  return (
    <Screen refreshing={stats.isRefetching} onRefresh={() => { void stats.refetch(); void shift.refetch() }}>
      <Card>
        <Text variant="subtitle">{user?.full_name}</Text>
        <Text variant="muted">{user?.phone}</Text>
        <Text variant="small">Transport: {profile?.vehicle_type || '—'} · sig'im {profile?.capacity_liters ?? '—'} L</Text>
        <Text variant="small">Ishlay boshlagan: {formatDateTime(profile?.working_since)}</Text>
      </Card>
      {s ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}><Text>Jami yetkazilgan</Text><Text style={{ fontWeight: '700' }}>{s.lifetime_delivered}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text>Muvaffaqiyatsiz</Text><Text>{s.failed}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text>Yig'ilgan naqd</Text><Text>{formatMoney(s.cash_collected)}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text>Takliflar: qabul / rad / o'tgan</Text><Text>{s.offers_accepted} / {s.offers_rejected} / {s.offers_expired}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text>O'rtacha yetkazish</Text><Text>{formatDuration(profile?.average_delivery_seconds)}</Text></Row>
        </Card>
      ) : null}
      {shift.data ? (
        <Card>
          <Text variant="subtitle">Smenalar</Text>
          {shift.data.current ? <Text>Joriy smena: {formatDateTime(shift.data.current.started_at)} dan</Text> : <Text variant="muted">Hozir smenada emassiz</Text>}
          {shift.data.history.slice(0, 5).map((h) => <Text key={h.id} variant="small">{formatDateTime(h.started_at)} — {formatDuration(h.duration_seconds)}</Text>)}
        </Card>
      ) : null}
      <Button title="Bildirishnomalar" variant="secondary" onPress={() => go('Notifications')} />
      <Button title="Operator bilan chat" variant="secondary" onPress={() => go('Support')} />
      <Button title="Chiqish" variant="danger" onPress={() => Alert.alert('Chiqasizmi?', 'Chiqishda siz oflayn qilinasiz.', [{ text: "Yo'q" }, { text: 'Ha', onPress: () => void signOut() }])} />
    </Screen>
  )
}
