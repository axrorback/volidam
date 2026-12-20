import React, { type ReactNode } from 'react'
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text as RNText, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { errorMessage } from '../api/errors'
import { colors, radius, spacing } from './theme'

export function Screen({ children, scroll = true, refreshing, onRefresh, style }: {
  children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; style?: StyleProp<ViewStyle>
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['left', 'right']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, style]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }, style]}>{children}</View>
      )}
    </SafeAreaView>
  )
}

export function Text({ variant = 'body', style, ...props }: TextProps & { variant?: 'title' | 'subtitle' | 'body' | 'muted' | 'small' | 'error' }) {
  return <RNText {...props} style={[styles[variant], style]} />
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, testID, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost'; loading?: boolean; disabled?: boolean; testID?: string; style?: StyleProp<ViewStyle>
}) {
  const off = disabled || loading
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [styles.button, styles[`btn_${variant}`], off && styles.disabled, pressed && !off && styles.pressed, style]}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#fff' : colors.primary} /> : (
        <RNText style={[styles.buttonText, (variant === 'secondary' || variant === 'ghost') && { color: colors.primary }]}>{title}</RNText>
      )}
    </Pressable>
  )
}

export function Input({ label, error, ...props }: TextInputProps & { label?: string; error?: string | null }) {
  return (
    <View style={{ marginBottom: spacing(3) }}>
      {label ? <Text variant="small" style={{ marginBottom: 4 }}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.input, error ? { borderColor: colors.danger } : null, props.style]} />
      {error ? <Text variant="error">{error}</Text> : null}
    </View>
  )
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) return <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}>{children}</Pressable>
  return <View style={[styles.card, style]}>{children}</View>
}

export function Badge({ label, tone = 'default' }: { label: string; tone?: 'default' | 'success' | 'warning' | 'danger' | 'info' }) {
  const bg = { default: colors.border, success: colors.successSoft, warning: colors.warningSoft, danger: colors.dangerSoft, info: colors.primarySoft }[tone]
  const fg = { default: colors.text, success: colors.success, warning: colors.warning, danger: colors.danger, info: colors.primaryDark }[tone]
  return <View style={[styles.badge, { backgroundColor: bg }]}><RNText style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{label}</RNText></View>
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing(2) }, style]}>{children}</View>
}

export function Loading() {
  return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <View style={styles.center}>
      <Text variant="error" style={{ textAlign: 'center', marginBottom: spacing(3) }}>{errorMessage(error)}</Text>
      {onRetry ? <Button title="Qayta urinish" variant="secondary" onPress={onRetry} /> : null}
    </View>
  )
}

export function Empty({ text }: { text: string }) {
  return <View style={[styles.center, { paddingVertical: spacing(10) }]}><Text variant="muted">{text}</Text></View>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing(4), gap: spacing(3) },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing(6) },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  small: { fontSize: 13, color: colors.muted },
  error: { fontSize: 13, color: colors.danger, marginTop: 4 },
  button: { minHeight: 48, borderRadius: radius, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing(4) },
  btn_primary: { backgroundColor: colors.primary },
  btn_secondary: { backgroundColor: colors.primarySoft },
  btn_danger: { backgroundColor: colors.danger },
  btn_ghost: { backgroundColor: 'transparent' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius, paddingHorizontal: spacing(3), paddingVertical: spacing(3), fontSize: 16, backgroundColor: '#fff', color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius, padding: spacing(4), borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
})
