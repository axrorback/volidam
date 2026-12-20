/* Shared Jest mocks for native modules (used by shared, customer and courier). */
/* eslint-env jest */
const keychainStore = {}
jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AccessibleAfterFirstUnlockThisDeviceOnly' },
  setGenericPassword: jest.fn(async (u, p, o) => { keychainStore[o?.service ?? 'default'] = { username: u, password: p }; return { service: o?.service } }),
  getGenericPassword: jest.fn(async (o) => keychainStore[o?.service ?? 'default'] ?? false),
  resetGenericPassword: jest.fn(async (o) => { delete keychainStore[o?.service ?? 'default']; return true }),
}))
jest.mock('@react-native-async-storage/async-storage', () => {
  const m = new Map()
  return { __esModule: true, default: { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v) }, removeItem: async (k) => { m.delete(k) } } }
})
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(async () => 'fcm-test-token'),
  onMessage: jest.fn(() => () => {}),
  onTokenRefresh: jest.fn(() => () => {}),
  requestPermission: jest.fn(async () => 1),
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2 },
}))
jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn((ok) => ok({ coords: { latitude: 41.311, longitude: 69.279, accuracy: 8, speed: 0, heading: 0, altitude: null, altitudeAccuracy: null }, timestamp: Date.now() })),
    watchPosition: jest.fn(() => 1),
    clearWatch: jest.fn(),
    requestAuthorization: jest.fn((ok) => ok()),
  },
}))
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(async () => ({ assets: [{ uri: 'file:///tmp/photo.jpg', type: 'image/jpeg', fileName: 'photo.jpg' }] })),
}))
jest.mock('react-native-maps', () => {
  const React = require('react')
  const { View } = require('react-native')
  const Mock = (props) => React.createElement(View, props, props.children)
  return { __esModule: true, default: Mock, Marker: Mock, Polyline: Mock, Circle: Mock, PROVIDER_GOOGLE: 'google' }
})
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default)
