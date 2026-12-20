import 'react-native-get-random-values'
import { AppRegistry } from 'react-native'
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging'
import App from './src/App'
import { name as appName } from './app.json'

// Background pushes are displayed by the OS (notification payload); nothing to do here.
try {
  setBackgroundMessageHandler(getMessaging(), async () => undefined)
} catch {
  // Firebase not configured in this build (no google-services.json): push disabled.
}

AppRegistry.registerComponent(appName, () => App)
