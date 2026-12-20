# Mobile development

Two React Native apps sharing one library, as npm workspaces under `mobile/`:

```
mobile/
  shared/    @volidam/shared – API client, auth store, realtime socket, push, location, support chat, UI kit
  customer/  Volidam (uz.volidam.customer) – catalogue, cart, checkout, Click, tracking, support
  courier/   Volidam Kuryer (uz.volidam.courier) – offers, active orders, proof of delivery, support
```

React Native 0.89 (new architecture), TypeScript, React Navigation 7, TanStack Query, Zustand, `react-native-keychain`, `@react-native-firebase/messaging`, `@react-native-community/geolocation`, `react-native-image-picker` (camera only), `react-native-maps`.

## Setup

```bash
cd mobile
npm install                 # installs all workspaces; node_modules is hoisted to mobile/node_modules
npm run typecheck           # tsc for shared, customer, courier
npm test                    # jest for all workspaces

cd customer && npx react-native start      # Metro
npx react-native run-android                # or run-ios (after `cd ios && pod install`)
```

Native projects reference the hoisted `../../node_modules` (Android `settings.gradle`, `app/build.gradle`; iOS Podfile via `node`), and Metro watches the whole `mobile/` folder.

## Configuration

`customer/src/env.ts`, `courier/src/env.ts`: `apiUrl`, `wsUrl` (dev defaults: Android emulator `10.0.2.2:8000`, iOS simulator `localhost:8000`). For release builds set the production `https://api…` / `wss://api…` values.

| Item | Where | In git? |
|---|---|---|
| Firebase Android | `customer/android/app/google-services.json`, `courier/android/app/google-services.json` | No |
| Firebase iOS | `GoogleService-Info.plist` in each iOS project | No |
| Google Maps API key | Android: `MAPS_API_KEY` in `~/.gradle/gradle.properties` or env (manifest placeholder); iOS: Apple Maps by default | No |
| Release signing | `android/app/*.keystore` + gradle properties; Apple certificates/profiles | No |

Without the Firebase files the apps run but push registration is skipped (logged).

## Security rules implemented

* Access token in memory only; refresh token in Keychain/Keystore (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`).
* Single-flight refresh; on refresh failure the session is cleared and the user returns to login.
* No merchant secrets in the app; Click payment URL comes from the backend; payment success is read from the backend/WebSocket only.
* Proof photos only from `launchCamera`; no gallery picker in the courier app.
* Prices/totals displayed from server responses; checkout sends only product IDs, quantities, address ID, payment method and an `Idempotency-Key`.

## Courier location

Foreground tracking only: while online and the app is active, `LocationTracker` sends `location.update` over the courier WebSocket (REST fallback) respecting `location_min_interval_seconds` and a distance filter. **Background location (Android foreground service / iOS background mode) is not implemented yet** — couriers must keep the app open. See PROJECT_STATUS.

## Deep links

`volidam://` (customer, e.g. `volidam://payment-return` from Click) and `volidamcourier://` (courier).

## Release checklist

1. Set production `env.ts` values, bump `versionCode`/`versionName` and iOS build number.
2. Add Firebase files and Maps key; enable APNs.
3. Android: `cd android && ./gradlew bundleRelease` with release keystore. iOS: archive in Xcode.
4. Test on real devices: OTP login, push in background, camera proof, map, Click return.
