# Svitlo Odesa API

HTTP API for electricity outage schedules in Odesa. It stores the queues published by [Alerts Energy](https://alerts.energy), and sends Expo push reminders before an outage and when a schedule changes.

## What it does

- Syncs today and tomorrow from Alerts Energy every five minutes. With more than one instance, only one runs that sync.
- Serves schedules as outage intervals (`09:30`–`12:30`), not as raw hour codes.
- Signs users in with Google. Access tokens are JWT. Refresh tokens are stored as SHA-256 hashes and rotated.
- Registers Expo push tokens and plans reminder jobs in BullMQ.

Base path: `/api/v1`. Interactive docs: `/docs` when `SWAGGER_ENABLED=true`.

## Requirements

- Node.js 24
- PostgreSQL 17
- Redis 7

`docker compose up -d postgres redis` starts both. Copy `.env.example` to `.env` and fill in the database, Redis, Alerts Energy, Google and JWT values. `JWT_ACCESS_SECRET` must be at least 64 characters.

From the host, Postgres is published on `DB_PORT` (often `5433`, because Windows may already use `5432`). The API container uses `DB_HOST=postgres` and `DB_PORT=5432`. Redis on the host is `127.0.0.1:6379`; inside the API container it is `redis`.

## Run

```bash
npm install
npm run migration:run
npm run start:dev
```

`npm run build && npm run start:prod` runs the compiled app.

Migrations are a release step. They are not applied automatically when the process starts.

## Schedules

`GET /api/v1/schedules` returns every queue inside a date window. The default window is today through the next six days in Europe/Kyiv. `from` and `to` (`YYYY-MM-DD`) move that window. The longest accepted window is 31 days.

`GET /api/v1/schedules/1.1?date=2026-12-04` returns one queue for one day, including a day outside the default window. Without `date`, that route uses the same seven-day window.

Queue numbers are `1.1` through `6.2`.

## Limits

Each IP address gets 60 requests per minute. Sign-in, refresh and logout get 10 per minute. Health checks are not counted. Behind a local proxy the app trusts the loopback address, so the limit follows the client IP.

## Tests

```bash
npm test
npm run test:e2e
```

`npm test` does not need Postgres or Redis. End-to-end tests do: they boot the app and call the HTTP API. Run them in CI, not in a pre-commit hook.

`npm run openapi:check` fails when `openapi/openapi.json` no longer matches the running routes. Regenerate it with `npm run openapi:generate`.
