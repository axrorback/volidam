import { authApi, errorMessage, OtpScreen, PhoneLoginScreen, useAuth } from '@volidam/shared'
import React, { useState } from 'react'
import { Alert } from 'react-native'
import type { AuthProps } from '../navigation'
import { AddressForm, type AddressFormValue } from './AddressFormScreen'
import { Input, Screen, Text } from '@volidam/shared'

export function PhoneScreen({ navigation }: AuthProps<'Phone'>) {
  return (
    <PhoneLoginScreen
      title="Volidam"
      subtitle="Ichimlik suvi uyingizgacha. Kirish yoki ro'yxatdan o'tish uchun telefon raqamingizni kiriting."
      onCodeSent={(phone, resendIn) => navigation.navigate('Otp', { phone, resendIn })}
    />
  )
}

export function OtpVerifyScreen({ route, navigation }: AuthProps<'Otp'>) {
  return (
    <OtpScreen
      phone={route.params.phone}
      initialResendIn={route.params.resendIn}
      onRegistrationRequired={(token) => navigation.replace('Register', { registrationToken: token })}
    />
  )
}

export function RegisterScreen({ route }: AuthProps<'Register'>) {
  const signIn = useAuth((s) => s.signIn)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const submit = async (address: AddressFormValue) => {
    if (name.trim().length < 2) {
      Alert.alert('Ismingizni kiriting')
      return
    }
    setLoading(true)
    try {
      const res = await authApi.register(route.params.registrationToken, name.trim(), address)
      await signIn(res.access, res.refresh, res.user)
    } catch (e) {
      Alert.alert('Xatolik', errorMessage(e))
    } finally {
      setLoading(false)
    }
  }
  return (
    <Screen>
      <Text variant="title">Ro'yxatdan o'tish</Text>
      <Input label="Ism familiya" value={name} onChangeText={setName} autoFocus testID="register-name" />
      <Text variant="subtitle">Yetkazish manzili</Text>
      <AddressForm submitTitle="Ro'yxatdan o'tish" loading={loading} onSubmit={submit} />
    </Screen>
  )
}
