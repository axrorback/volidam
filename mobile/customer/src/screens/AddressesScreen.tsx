import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Badge, Button, Card, Empty, ErrorView, Loading, Row, Screen, Text } from '@volidam/shared'
import React from 'react'
import { Alert } from 'react-native'
import { addressApi, type Address } from '../api'
import type { MainProps } from '../navigation'

export const useAddresses = () => useQuery({ queryKey: ['addresses'], queryFn: addressApi.list })
export const addressLine = (a: Pick<Address, 'full_address' | 'entrance' | 'floor' | 'apartment'>) =>
  [a.full_address, a.entrance && `${a.entrance}-podyezd`, a.floor && `${a.floor}-qavat`, a.apartment && `${a.apartment}-xonadon`].filter(Boolean).join(', ')
export const TITLE_LABEL: Record<string, string> = { HOME: 'Uy', WORK: 'Ish', OTHER: 'Boshqa' }

export function AddressesScreen({ navigation }: MainProps<'Addresses'>) {
  const qc = useQueryClient()
  const q = useAddresses()
  const refresh = () => qc.invalidateQueries({ queryKey: ['addresses'] })
  const setDefault = useMutation({ mutationFn: addressApi.setDefault, onSuccess: refresh })
  const remove = useMutation({ mutationFn: addressApi.remove, onSuccess: refresh })
  if (q.isLoading) return <Loading />
  if (q.error) return <ErrorView error={q.error} onRetry={q.refetch} />
  return (
    <Screen refreshing={q.isRefetching} onRefresh={q.refetch}>
      <Button title="Yangi manzil" onPress={() => navigation.navigate('AddressForm')} />
      {q.data?.length ? q.data.map((a) => (
        <Card key={a.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{TITLE_LABEL[a.title] ?? a.title}</Text>
            {a.is_default ? <Badge label="Asosiy" tone="info" /> : null}
          </Row>
          <Text>{addressLine(a)}</Text>
          <Row style={{ marginTop: 8 }}>
            <Button title="Tahrirlash" variant="ghost" onPress={() => navigation.navigate('AddressForm', { address: a })} />
            {!a.is_default ? <Button title="Asosiy qilish" variant="ghost" onPress={() => setDefault.mutate(a.id)} /> : null}
            <Button title="O'chirish" variant="ghost" onPress={() => Alert.alert("Manzilni o'chirasizmi?", '', [{ text: "Yo'q" }, { text: 'Ha', style: 'destructive', onPress: () => remove.mutate(a.id) }])} />
          </Row>
        </Card>
      )) : <Empty text="Manzillar yo'q" />}
    </Screen>
  )
}
