import { createBottomTabNavigator, type BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import { NavigationContainer, type CompositeScreenProps } from '@react-navigation/native'
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  colors, configure, ErrorView, Loading, NewConversationScreen, NotificationsScreen, onBeforeLogout, registerForPush,
  SupportChatScreen, SupportListScreen, unregisterPush, useAuth,
} from '@volidam/shared'
import React, { useEffect } from 'react'
import { Alert, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ENV } from './env'
import type { AuthStackParams, MainStackParams, TabParams } from './navigation'
import { AddressesScreen } from './screens/AddressesScreen'
import { AddressFormScreen } from './screens/AddressFormScreen'
import { OtpVerifyScreen, PhoneScreen, RegisterScreen } from './screens/AuthScreens'
import { CartView, useCart } from './screens/CartScreen'
import { CatalogView } from './screens/CatalogScreen'
import { CheckoutScreen } from './screens/CheckoutScreen'
import { HomeScreen } from './screens/HomeScreen'
import { OrderDetailScreen } from './screens/OrderDetailScreen'
import { OrdersView } from './screens/OrdersScreen'
import { PaymentScreen } from './screens/PaymentScreen'
import { ProductScreen } from './screens/ProductScreen'
import { ProfileView } from './screens/ProfileScreen'

configure({ apiUrl: ENV.apiUrl, wsUrl: ENV.wsUrl, app: 'customer' })

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000 } } })
const AuthStack = createNativeStackNavigator<AuthStackParams>()
const Stack = createNativeStackNavigator<MainStackParams>()
const Tabs = createBottomTabNavigator<TabParams>()

type TabProps<K extends keyof TabParams> = CompositeScreenProps<BottomTabScreenProps<TabParams, K>, NativeStackScreenProps<MainStackParams>>

const icon = (glyph: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 18 }}>{glyph}</Text>

function MainTabs() {
  const cart = useCart()
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{ title: 'Volidam', tabBarLabel: 'Asosiy', tabBarIcon: icon('⌂') }} />
      <Tabs.Screen name="Shop" options={{ title: 'Katalog', tabBarIcon: icon('▦') }}>
        {({ navigation }: TabProps<'Shop'>) => <CatalogView onOpenProduct={(id) => navigation.navigate('Product', { id })} />}
      </Tabs.Screen>
      <Tabs.Screen name="Cart" options={{ title: 'Savat', tabBarIcon: icon('🛒'), tabBarBadge: cart.data?.item_count || undefined }}>
        {({ navigation }: TabProps<'Cart'>) => <CartView onCheckout={() => navigation.navigate('Checkout')} />}
      </Tabs.Screen>
      <Tabs.Screen name="Orders" options={{ title: 'Buyurtmalar', tabBarIcon: icon('☰') }}>
        {({ navigation }: TabProps<'Orders'>) => <OrdersView onOpen={(id) => navigation.navigate('OrderDetail', { id })} />}
      </Tabs.Screen>
      <Tabs.Screen name="Profile" options={{ title: 'Profil', tabBarIcon: icon('☺') }}>
        {({ navigation }: TabProps<'Profile'>) => <ProfileView go={(s) => navigation.navigate(s)} />}
      </Tabs.Screen>
    </Tabs.Navigator>
  )
}

function MainNavigator() {
  useEffect(() => {
    registerForPush((title, body) => Alert.alert(title, body)).catch((e) => console.warn('Push disabled:', e?.message))
    onBeforeLogout(unregisterPush)
  }, [])
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Product" component={ProductScreen} options={{ title: 'Mahsulot' }} />
      <Stack.Screen name="Catalog" options={({ route }) => ({ title: route.params.title ?? 'Katalog' })}>
        {({ route, navigation }) => <CatalogView initialCategory={route.params.categoryId} onOpenProduct={(id) => navigation.navigate('Product', { id })} />}
      </Stack.Screen>
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Rasmiylashtirish' }} />
      <Stack.Screen name="Payment" component={PaymentScreen} options={{ title: "To'lov" }} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: 'Buyurtma' }} />
      <Stack.Screen name="Addresses" component={AddressesScreen} options={{ title: 'Manzillar' }} />
      <Stack.Screen name="AddressForm" component={AddressFormScreen} options={{ title: 'Manzil' }} />
      <Stack.Screen name="Notifications" options={{ title: 'Bildirishnomalar' }}>
        {({ navigation }) => (
          <NotificationsScreen onOpen={(n) => {
            const orderId = n.data?.order_id
            if (typeof orderId === 'string') navigation.navigate('OrderDetail', { id: orderId })
          }} />
        )}
      </Stack.Screen>
      <Stack.Screen name="Support" options={{ title: "Qo'llab-quvvatlash" }}>
        {({ navigation }) => <SupportListScreen onOpen={(id) => navigation.navigate('SupportChat', { id })} onNew={() => navigation.navigate('NewConversation')} />}
      </Stack.Screen>
      <Stack.Screen name="SupportChat" options={{ title: 'Chat' }}>
        {({ route }) => <SupportChatScreen conversationId={route.params.id} />}
      </Stack.Screen>
      <Stack.Screen name="NewConversation" options={{ title: 'Yangi murojaat' }}>
        {({ route, navigation }) => (
          <NewConversationScreen orderId={route.params?.orderId} orderNumber={route.params?.orderNumber} onCreated={(id) => navigation.replace('SupportChat', { id })} />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  )
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Phone" component={PhoneScreen} options={{ headerShown: false }} />
      <AuthStack.Screen name="Otp" component={OtpVerifyScreen} options={{ title: '' }} />
      <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: "Ro'yxatdan o'tish" }} />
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

const linking = { prefixes: ['volidam://'], config: { screens: {} } }

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <NavigationContainer linking={linking}>
          <Root />
        </NavigationContainer>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}

