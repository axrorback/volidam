import React, { useEffect, useState } from 'react'
import { View } from 'react-native'
import { errorMessage } from '../api/errors'
import { Button, Input, Screen, Text } from '../ui/components'
import { normalizeUzPhone } from '../ui/format'
import { spacing } from '../ui/theme'
import { authApi } from './api'
import { useAuth } from './store'

export function PhoneLoginScreen({ title, subtitle, onCodeSent }: { title: string; subtitle: string; onCodeSent: (phone: string, resendIn: number) => void }) {
  const [phone, setPhone] = useState('+998 ')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submit = async () => {
    setError(null)
    setLoading(true)
    const normalized = normalizeUzPhone(phone)
    try {
      const res = await authApi.requestOtp(normalized)
      onCodeSent(normalized, res.resend_in)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }
  return (
    <Screen>
      <View style={{ marginTop: spacing(10), marginBottom: spacing(6) }}>
        <Text variant="title">{title}</Text>
        <Text variant="muted" style={{ marginTop: spacing(2) }}>{subtitle}</Text>
      </View>
      <Input label="Telefon raqami" keyboardType="phone-pad" value={phone} onChangeText={setPhone} autoFocus error={error} testID="phone-input" textContentType="telephoneNumber" />
      <Button title="Kod olish" onPress={submit} loading={loading} disabled={phone.replace(/\D/g, '').length < 12} testID="request-otp" />
    </Screen>
  )
}

export function OtpScreen({ phone, initialResendIn, onRegistrationRequired }: { phone: string; initialResendIn: number; onRegistrationRequired?: (token: string) => void }) {
  const signIn = useAuth((s) => s.signIn)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(initialResendIn)
  useEffect(() => {
    if (resendIn <= 0) return
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendIn])

  const verify = async (value = code) => {
    if (value.length < 4) return
    setError(null)
    setLoading(true)
    try {
      const res = await authApi.verifyOtp(phone, value)
      if (res.status === 'authenticated') await signIn(res.access, res.refresh, res.user)
      else if (onRegistrationRequired) onRegistrationRequired(res.registration_token)
      else setError("Bu raqam ro'yxatdan o'tmagan.")
    } catch (e) {
      setError(errorMessage(e))
      setCode('')
    } finally {
      setLoading(false)
    }
  }
  const resend = async () => {
    try {
      const res = await authApi.requestOtp(phone)
      setResendIn(res.resend_in)
      setError(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }
  return (
    <Screen>
      <Text variant="title" style={{ marginTop: spacing(6) }}>SMS kod</Text>
      <Text variant="muted">{phone} raqamiga yuborilgan kodni kiriting.</Text>
      <Input
        keyboardType="number-pad"
        value={code}
        maxLength={6}
        autoFocus
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        onChangeText={(v) => {
          const digits = v.replace(/\D/g, '')
          setCode(digits)
          if (digits.length === 6) void verify(digits)
        }}
        error={error}
        testID="otp-input"
        style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }}
      />
      <Button title="Tasdiqlash" onPress={() => verify()} loading={loading} disabled={code.length < 4} testID="verify-otp" />
      <Button title={resendIn > 0 ? `Qayta yuborish (${resendIn})` : 'Kodni qayta yuborish'} variant="ghost" disabled={resendIn > 0} onPress={resend} />
    </Screen>
  )
}
