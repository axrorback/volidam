# Volidam

Suv yetkazib berish platformasi (O'zbekiston) — water-delivery marketplace for Uzbekistan: customers order bottled water in a mobile app, couriers deliver it, administrators and support operators run everything from a web dashboard.

| Part | Folder | Stack |
|---|---|---|
| Backend API + realtime | [`backend/`](backend) | Django 6, DRF, Channels, Celery, PostgreSQL/PostGIS, Redis, Kafka (transactional outbox), uv |
| Admin + operator dashboard | [`admin/`](admin) | React 19, Vite, TypeScript, Tailwind, TanStack Query, Recharts, Leaflet |
| Customer and courier apps | [`mobile/`](mobile) | React Native 0.89, TypeScript, React Navigation, TanStack Query, Zustand, Firebase Messaging |
| Infrastructure | [`docker-compose.yml`](docker-compose.yml), [`infra/`](infra), [`scripts/`](scripts) | Docker Compose, Caddy (auto HTTPS), backup/restore scripts |
| Documentation | [`docs/`](docs) | Architecture, API, events, operations |

## Features

* **Customers**: SMS OTP login and registration, map-confirmed addresses, catalogue with banners, server-side cart, idempotent checkout, Cash or Click payment, live order tracking with courier on the map, order history, notifications, support chat.
* **Couriers** (admin-authorised numbers only): online/offline shifts, live location, nearby order offers with neighbourhood batching, accept/reject, pickup → on the way → camera + GPS proof of delivery, cash collection, failed-delivery reports, statistics, support chat.
* **Admins**: dashboard and live map, orders (assign/reassign, status, cancel/refund), couriers (create, authorise, track, stats), customers, products and categories, warehouses and stock movements, payments and refunds, delivery-proof review, banners and push broadcasts, analytics with CSV/XLSX export, system settings, staff accounts, audit log.
* **Support operators** (separate `OPERATOR` role): real-time support console in the admin panel — live queue, assign/transfer, typing and read receipts, image attachments, customer/courier context with their orders.

## Quick start (Docker)

```bash
cp .env.example .env        # fill in domains, secrets and provider credentials
mkdir -p secrets            # put firebase.json here (push notifications)
docker compose up -d --build
docker compose exec backend python manage.py create_staff --phone +998XXXXXXXXX --name "Admin" --role SUPERADMIN
```

* API: `https://$API_DOMAIN/api/v1/` — OpenAPI docs at `/api/docs/`
* Admin panel: `https://$ADMIN_DOMAIN/`

Local development without Docker: [backend/README.md](backend/README.md), [admin/README.md](admin/README.md), [mobile/README.md](mobile/README.md).

## Documentation

| Topic | Document |
|---|---|
| System overview | [architecture.md](docs/architecture.md) |
| Data model | [database-schema.md](docs/database-schema.md), [er-diagram.md](docs/er-diagram.md) |
| REST API | [api-reference.md](docs/api-reference.md) |
| Login, tokens, roles | [authentication.md](docs/authentication.md) |
| Payments | [payment-integration.md](docs/payment-integration.md), [click-integration.md](docs/click-integration.md) |
| Events and realtime | [kafka-events.md](docs/kafka-events.md), [websocket-events.md](docs/websocket-events.md), [notification-system.md](docs/notification-system.md) |
| Courier logic | [courier-dispatch.md](docs/courier-dispatch.md), [delivery-verification.md](docs/delivery-verification.md) |
| Clients | [mobile-development.md](docs/mobile-development.md), [admin-development.md](docs/admin-development.md) |
| Operations | [deployment.md](docs/deployment.md), [backup-restore.md](docs/backup-restore.md), [security.md](docs/security.md) |

What is done, what is not, and what needs real credentials: **[PROJECT_STATUS.md](PROJECT_STATUS.md)**.

## Tests

```bash
cd backend && uv run pytest && uv run ruff check .
cd admin && npm ci && npm test && npm run build
cd mobile && npm install && npm run typecheck && npm test
```
