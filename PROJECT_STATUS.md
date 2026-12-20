# Project status

_Last updated: 2026-12-20._ Status words mean exactly this:

* **Done** — implemented and covered by automated tests or a build that was actually run.
* **Done, not verified externally** — code is complete but depends on a third-party service or device that was not available, so it has never run against the real thing.
* **Partial** — works with known gaps listed.
* **Not started** — nothing implemented.

## Verification actually performed

| Check | Result |
|---|---|
| Backend `uv run pytest` (PostgreSQL 16 + PostGIS, Redis) | **102 passed** |
| Backend `uv run ruff check .` | clean |
| Admin `tsc -b` + `vite build` | OK (code-split, main chunk ≈ 383 kB) |
| Admin `vitest` | 11 passed (4 files) |
| Admin `oxlint` | 0 errors, 3 minor warnings |
| Mobile `npm run typecheck` (shared, customer, courier) | OK |
| Mobile Jest | shared 14, customer 4, courier 8 — all passed |
| Mobile Metro release bundles (customer Android, courier iOS) | built successfully |
| Mobile native builds (Gradle / Xcode) | **not run** — no Android SDK / macOS in the build environment |
| `docker compose config` with `.env.example` | valid |
| Caddyfile `caddy validate` | valid |
| Caddy image (admin SPA build + Caddy) | built successfully |
| Backend image, build stage (`uv sync --frozen --no-dev`) | built successfully |
| Backend image, runtime stage (Debian apt: GDAL/GEOS/PROJ) | **not verified** — Debian mirrors were unreachable from the build sandbox |
| Full stack `docker compose up` end-to-end | **not run** |

## Backend

| Area | Status | Notes |
|---|---|---|
| Accounts, roles (CUSTOMER, COURIER, OPERATOR, ADMIN, SUPERADMIN) | Done | |
| OTP login, registration, JWT rotation + reuse detection, device sessions, staff password login | Done | |
| Eskiz SMS provider | Done, not verified externally | Needs `ESKIZ_EMAIL/PASSWORD`; Console provider used in dev |
| Addresses (PostGIS), reverse geocoding (Nominatim) | Done | Nominatim public server has strict usage limits — use own instance or a commercial geocoder at scale |
| Catalogue, categories, images, banners | Done | |
| Inventory: warehouses, stock, reservations, movements, low-stock alerts | Done | |
| Cart, checkout (server pricing, idempotency) | Done | |
| Order state machine + history | Done | |
| Cash payment (courier confirmation) | Done | |
| Click SHOP-API prepare/complete | Done, not verified externally | Implemented from docs.click.uz; must be tested with Click test credentials |
| Click refunds (Merchant API reversal) | Done, not verified externally | Reversal endpoint path/conditions must be confirmed with Click for the merchant account; without Merchant API credentials refunds stay `REFUND_PENDING` for manual handling |
| Dispatch engine (radii, scoring, fan-out, expiry, batching, admin override) | Done | Straight-line distances; no road routing / traffic ETA |
| Courier location (WS + REST), retention purge, inactivity alerts | Done | |
| Delivery proof (camera, GPS classification, review) | Done | |
| Notifications: in-app, WebSocket, FCM | Done (FCM: not verified externally) | Needs Firebase service account |
| Broadcasts and advertisements | Done | |
| Support chat + operator console API (WS + REST) | Done | |
| Transactional outbox, Kafka relay, idempotent consumers, DLQ | Done | Tests run the in-process path (`KAFKA_ENABLED=false`); never run against a live Kafka broker |
| Analytics + CSV/XLSX export | Done | |
| Audit log | Done | |
| S3-compatible media storage | Partial | Settings exist; requires adding `django-storages[s3]` and testing |
| Sentry | Done, not verified externally | Needs DSN |

## Admin dashboard

| Area | Status |
|---|---|
| Login, role-based navigation, token refresh | Done |
| Dashboard, live map (WebSocket) | Done |
| Orders, order detail, assign/reassign, status, cancel, refund | Done |
| Support operator console (live queue, chat, assign/transfer, attachments, context) | Done |
| Customers, couriers (create/authorise/track/stats), products, inventory, payments, delivery proofs, marketing, analytics, staff, settings, audit | Done |
| Russian / English UI | Not started (Uzbek Latin only) |

Automated tests cover the API client, formatting, layout/role navigation and the support console; most pages have no component tests yet.

## Mobile apps

| Area | Status | Notes |
|---|---|---|
| Shared: API client, secure token storage, auth store, realtime socket, push registration, location, support chat, UI kit | Done | |
| Customer: OTP/registration, addresses with map pin, catalogue, cart, checkout, Click payment, orders, live tracking, notifications, support, profile | Done (JS level) | Native builds not run |
| Courier: OTP (authorised only), online/offline, offers with countdown, batch offers, order flow, cash collection, camera proof, failure report, statistics, support | Done (JS level) | Native builds not run |
| Courier **background** location | Not started | Tracking runs only while the app is in the foreground; needs an Android foreground service + iOS background location mode |
| Push notifications on device | Done, not verified externally | Needs `google-services.json` / `GoogleService-Info.plist` and APNs key |
| Maps on Android | Done, not verified externally | Needs `MAPS_API_KEY` |
| Offline mode / request queue | Not started | Apps show an offline state and retry; no queued writes |
| App icons, splash screens, store metadata | Not started | RN defaults |
| Russian / English UI | Not started | Uzbek Latin only |
| E2E tests (Detox/Maestro) | Not started | |

## Infrastructure

| Area | Status |
|---|---|
| Docker Compose (db, redis, kafka, migrate, backend, worker, beat, 2 consumers, caddy) | Done (config validated; full run not performed) |
| Caddy: auto HTTPS, SPA, API/WS proxy, security headers, log scrubbing | Done |
| Backup/restore scripts | Done (syntax-checked; not exercised against a live database) |
| CI pipeline (GitHub Actions) | Not started |
| Multi-node Kafka, managed DB, autoscaling | Not started (documented in deployment.md) |

## Required external configuration (blocked without the owner's accounts)

| Service | What is needed | Where |
|---|---|---|
| Click | Service ID, Merchant ID, Merchant User ID, Secret key; Prepare/Complete URLs registered | `.env`, Click cabinet |
| Eskiz.uz | Account email/password, approved sender | `.env` |
| Firebase | Project, Android/iOS apps, service-account JSON, APNs key | `secrets/firebase.json`, mobile native folders |
| Google Maps | Android Maps SDK key | Gradle property `MAPS_API_KEY` |
| Domains + TLS | DNS for API and admin domains, ACME email | `.env` |
| Geocoding | Own Nominatim or commercial geocoder for production volume | `.env` |
| Sentry (optional) | DSN | `.env` |
| App stores | Apple Developer and Google Play accounts, signing keys | outside repo |

## Recommended next steps

1. Run the stack on a staging server (`docker compose up`) and smoke-test the full order flow.
2. Test Click with test credentials; confirm the reversal API with Click support.
3. Build and run both apps on real Android/iOS devices with Firebase and Maps keys.
4. Implement courier background location.
5. Add CI (backend tests with a PostGIS service, admin and mobile checks).
