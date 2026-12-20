import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, colors, errorMessage, getCurrentFix, Input, Row, Screen, spacing, Text } from '@volidam/shared'
import React, { useEffect, useRef, useState } from 'react'
import { Alert, Pressable, View } from 'react-native'
import MapView, { Marker, type Region } from 'react-native-maps'
import { addressApi, type Address } from '../api'
import type { MainProps } from '../navigation'

export interface AddressFormValue {
  title: 'HOME' | 'WORK' | 'OTHER'
  full_address: string
  latitude: number
  longitude: number
  entrance: string
  floor: string
  apartment: string
  instructions: string
  gps_accuracy: number | null
}

const TASHKENT = { latitude: 41.3111, longitude: 69.2797 }
const TITLES: [AddressFormValue['title'], string][] = [['HOME', 'Uy'], ['WORK', 'Ish'], ['OTHER', 'Boshqa']]

/**
 * Map-based address picker. The pin is the delivery point the courier will be
 * verified against, so the customer must place it precisely; the typed
 * address text is informational.
 */
export function AddressForm({ initial, submitTitle, loading, onSubmit }: {
  initial?: Partial<AddressFormValue>; submitTitle: string; loading?: boolean; onSubmit: (v: AddressFormValue) => void
}) {
  const [value, setValue] = useState<AddressFormValue>({
    title: 'HOME', full_address: '', entrance: '', floor: '', apartment: '', instructions: '', gps_accuracy: null,
    latitude: TASHKENT.latitude, longitude: TASHKENT.longitude, ...initial,
  })
  const [pinned, setPinned] = useState(Boolean(initial?.latitude))
  const [locating, setLocating] = useState(false)
  const mapRef = useRef<MapView>(null)
  const set = (patch: Partial<AddressFormValue>) => setValue((v) => ({ ...v, ...patch }))

  const reverse = async (latitude: number, longitude: number) => {
    try {
      const res = await addressApi.reverse(latitude, longitude)
      if (res.found && res.address?.full_address) set({ full_address: res.address.full_address })
    } catch {
      /* geocoder optional: the user can type the address */
    }
  }

  const useMyLocation = async () => {
    setLocating(true)
    try {
      const fix = await getCurrentFix({ maxAgeMs: 10000 })
      set({ latitude: fix.latitude, longitude: fix.longitude, gps_accuracy: fix.accuracy })
      setPinned(true)
      mapRef.current?.animateToRegion({ latitude: fix.latitude, longitude: fix.longitude, latitudeDelta: 0.004, longitudeDelta: 0.004 })
      void reverse(fix.latitude, fix.longitude)
    } catch (e) {
      Alert.alert('Joylashuv', errorMessage(e))
    } finally {
      setLocating(false)
    }
  }

  useEffect(() => {
    if (!initial?.latitude) void useMyLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const region: Region = { latitude: value.latitude, longitude: value.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }
  return (
    <View style={{ gap: spacing(3) }}>
      <View style={{ height: 260, borderRadius: 12, overflow: 'hidden' }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={region}
          showsUserLocation
          onPress={(e) => {
            const { latitude, longitude } = e.nativeEvent.coordinate
            set({ latitude, longitude, gps_accuracy: null })
            setPinned(true)
            void reverse(latitude, longitude)
          }}
        >
          <Marker
            coordinate={{ latitude: value.latitude, longitude: value.longitude }}
            draggable
            onDragEnd={(e) => {
              const { latitude, longitude } = e.nativeEvent.coordinate
              set({ latitude, longitude, gps_accuracy: null })
              setPinned(true)
              void reverse(latitude, longitude)
            }}
          />
        </MapView>
      </View>
      <Text variant="small">Xaritada uyingiz kirish joyini bosing yoki belgini suring. Kuryer aynan shu nuqtaga keladi.</Text>
      <Button title="Mening joylashuvim" variant="secondary" loading={locating} onPress={useMyLocation} />
      <Row>
        {TITLES.map(([t, l]) => (
          <Pressable key={t} onPress={() => set({ title: t })} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: value.title === t ? colors.primary : colors.border }}>
            <Text style={{ color: value.title === t ? '#fff' : colors.text }}>{l}</Text>
          </Pressable>
        ))}
      </Row>
      <Input label="Manzil" value={value.full_address} onChangeText={(t) => set({ full_address: t })} placeholder="Ko'cha, uy raqami" testID="address-text" />
      <Row>
        <View style={{ flex: 1 }}><Input label="Podyezd" value={value.entrance} onChangeText={(t) => set({ entrance: t })} /></View>
        <View style={{ flex: 1 }}><Input label="Qavat" value={value.floor} onChangeText={(t) => set({ floor: t })} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Input label="Xonadon" value={value.apartment} onChangeText={(t) => set({ apartment: t })} /></View>
      </Row>
      <Input label="Kuryer uchun izoh" value={value.instructions} onChangeText={(t) => set({ instructions: t })} placeholder="Masalan: domofon ishlamaydi" />
      <Button title={submitTitle} loading={loading} disabled={!pinned || value.full_address.trim().length < 3} onPress={() => onSubmit({ ...value, full_address: value.full_address.trim() })} testID="address-submit" />
    </View>
  )
}

export function AddressFormScreen({ route, navigation }: MainProps<'AddressForm'>) {
  const qc = useQueryClient()
  const existing: Address | undefined = route.params?.address
  const save = useMutation({
    mutationFn: (v: AddressFormValue) => (existing ? addressApi.update(existing.id, v) : addressApi.create({ ...v, label: '' })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['addresses'] })
      navigation.goBack()
    },
    onError: (e) => Alert.alert('Xatolik', errorMessage(e)),
  })
  return (
    <Screen>
      <AddressForm initial={existing} submitTitle="Saqlash" loading={save.isPending} onSubmit={(v) => save.mutate(v)} />
    </Screen>
  )
}
