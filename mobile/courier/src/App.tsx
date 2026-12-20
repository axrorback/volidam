import { createBottomTabNavigator, type BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import { NavigationContainer, type CompositeScreenProps } from '@react-navigation/native'
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  colors, configure, ErrorView, Loading, NewConversationScreen, NotificationsScreen, onBeforeLogout, OtpScreen, PhoneLoginScreen, registerForPush,
  SupportChatScreen, SupportListScreen, unregisterPush, useAuth,
} from '@volidam/shared'
import React, { useEffect } from 'react'
import { Alert, AppState, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { courierApi } from './api'
import { ENV } from './env'
import type { AuthStackParams, MainStackParams, TabParams } from './navigation'
import { DashboardView } from './screens/DashboardScreen'
import { DeliveryProofScreen } from './screens/DeliveryProofScreen'
import { FailOrderScreen } from './screens/FailOrderScreen'
import { OrderDetailScreen } from './screens/OrderDetailScreen'
import { OrdersView } from './screens/OrdersScreen'
import { ProfileView } from './screens/ProfileScreen'
import { useCourier } from './services/courierStore'

configure({ apiUrl: ENV.apiUrl, wsUrl: ENV.wsUrl, app: 'courier' })

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10000 } } })
const AuthStack = createNativeStackNavigator<AuthStackParams>()
const Stack = createNativeStackNavigator<MainStackParams>()
const Tabs = createBottomTabNavigator<TabParams>()
type TabProps<K extends keyof TabParams> = CompositeScreenProps<BottomTabScreenProps<TabParams, K>, NativeStackScreenProps<MainStackParams>>
const icon = (glyph: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>

function MainTabs() {
  const offers = useCourier((s) => s.offers.length)
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="Dashboard" options={{ title: 'Volidam Kuryer', tabBarLabel: 'Asosiy', tabBarIcon: icon('⌂'), tabBarBadge: offers || undefined }}>
        {({ navigation }: TabProps<'Dashboard'>) => <DashboardView openOrder={(id) => navigation.navigate('OrderDetail', { id })} />}
      </Tabs.Screen>
      <Tabs.Screen name="Orders" options={{ title: 'Buyurtmalar', tabBarIcon: icon('☰') }}>
        {({ navigation }: TabProps<'Orders'>) => <OrdersView openOrder={(id) => navigation.navigate('OrderDetail', { id })} />}
      </Tabs.Screen>
      <Tabs.Screen name="Profile" options={{ title: 'Profil', tabBarIcon: icon('☺') }}>
        {({ navigation }: TabProps<'Profile'>) => <ProfileView go={(s) => navigation.navigate(s)} />}
      </Tabs.Screen>
    </Tabs.Navigator>
  )
}

function MainNavigator() {
  useEffect(() => {
    const store = useCourier.getState()
    store.start()
    registerForPush((title, body) => Alert.alert(title, body)).catch((e) => console.warn('Push disabled:', e?.message))
    onBeforeLogout(async () => {
      if (useCourier.getState().profile?.is_online) await courierApi.offline().catch(() => undefined)
      useCourier.getState().stop()
      await unregisterPush()
    })
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void useCourier.getState().refreshProfile().catch(() => undefined)
    })
    return () => sub.remove()
  }, [])
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Buyurtma' }} />
      <Stack.Screen name="DeliveryProof" component={DeliveryProofScreen} options={{ title: 'Yetkazish isboti' }} />
      <Stack.Screen name="FailOrder" component={FailOrderScreen} options={{ title: "Yetkazib bo'lmadi" }} />
      <Stack.Screen name="Notifications" options={{ title: 'Bildirishnomalar' }}>
        {({ navigation }) => <NotificationsScreen onOpen={(n) => { const id = n.data?.order_id; if (typeof id === 'string') navigation.navigate('OrderDetail', { id }) }} />}
      </Stack.Screen>
      <Stack.Screen name="Support" options={{ title: "Qo'llab-quvvatlash" }}>
        {({ navigation }) => <SupportListScreen onOpen={(id) => navigation.navigate('SupportChat', { id })} onNew={() => navigation.navigate('NewConversation')} />}
      </Stack.Screen>
      <Stack.Screen name="SupportChat" options={{ title: 'Chat' }}>
        {({ route }) => <SupportChatScreen conversationId={route.params.id} />}
      </Stack.Screen>
      <Stack.Screen name="NewConversation" options={{ title: 'Yangi murojaat' }}>
        {({ route, navigation }) => <NewConversationScreen orderId={route.params?.orderId} orderNumber={route.params?.orderNumber} onCreated={(id) => navigation.replace('SupportChat', { id })} />}
      </Stack.Screen>
    </Stack.Navigator>
  )
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Phone" options={{ headerShown: false }}>
        {({ navigation }) => (
          <PhoneLoginScreen
            title="Volidam Kuryer"
            subtitle="Administrator ro'yxatdan o'tkazgan telefon raqamingiz bilan kiring."
            onCodeSent={(phone, resendIn) => navigation.navigate('Otp', { phone, resendIn })}
          />
        )}
      </AuthStack.Screen>
      <AuthStack.Screen name="Otp" options={{ title: '' }}>
        {({ route }) => <OtpScreen phone={route.params.phone} initialResendIn={route.params.resendIn} />}
      </AuthStack.Screen>
    </AuthStack.Navigator>
  )
}

function Root() {
  const { status, bootstrap } = useAuth()
  useEffect(() => {
    void bootstrap()
  }, [bootstrap])
  useEffect(() => {
    if (status === 'signedOut') queryClient.clear()
  }, [status])
  if (status === 'loading') return <Loading />
  if (status === 'offline') return <ErrorView error={new Error("Internet aloqasi yo'q")} onRetry={bootstrap} />
  return status === 'signedIn' ? <MainNavigator /> : <AuthNavigator />
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer>
          <Root />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
