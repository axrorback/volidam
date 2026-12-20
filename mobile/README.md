# Volidam mobile apps

Two React Native (0.89, TypeScript) apps in one npm workspace:

| Folder | App | Bundle id |
| --- | --- | --- |
| `customer/` | Volidam (customers) | `uz.volidam.customer` |
| `courier/` | Volidam Kuryer (couriers) | `uz.volidam.courier` |
| `shared/` | `@volidam/shared`: API client, auth, WebSocket, push, support chat, UI kit | – |

```bash
cd mobile
npm install                 # one install for all three packages (hoisted node_modules)
npm run typecheck
npm test
npm run customer            # Metro for the customer app (or: npm run courier)
cd customer && npx react-native run-android   # or run-ios (after `cd ios && bundle exec pod install`)
```

Before a real device build you need (not in git):

- `customer/android/app/google-services.json`, `courier/android/app/google-services.json` and the iOS
  `GoogleService-Info.plist` files from your Firebase project (push notifications);
- `MAPS_API_KEY` (Google Maps SDK for Android) as a Gradle property or environment variable;
- production API/WebSocket URLs in `*/src/env.ts`.

Full guide: `../docs/mobile-development.md`.
