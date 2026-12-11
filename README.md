# Світло API

HTTP API for the Світло app. It keeps the electricity outage schedules for Odesa and reminds a signed-in user before the next cut.

The schedules come from [Alerts Energy](https://alerts.energy). The API stores them, turns hour codes into outage intervals, and sends Expo push notifications when a schedule changes or a cut is about to start.

Base path: `/api/v1`. Interactive docs are at `/docs` when `SWAGGER_ENABLED=true`.

## What the app calls

- **Schedules.** Public. Every queue for a date window, or one queue for one day.
- **Auth.** Google ID token in, JWT access token and a rotating refresh token out. `GET /auth/me` returns the current user.
- **Settings.** The chosen queue and how many minutes before a cut to send a warning.
- **Devices.** The Expo push token for this phone.
- **Health.** `/health/live` and `/health/ready`.

`GET /schedules` does not require a token. Queue, notification settings, and the push device belong to an account, so the app still signs the user in before it shows a screen.

## How a schedule becomes a push

Every five minutes one instance pulls today and tomorrow, writes the rows, and plans jobs. A second instance skips that run. The lock lives in Postgres.

```mermaid
flowchart LR
  alerts[Alerts Energy] --> sync[Sync]
  sync --> db[(Postgres)]
  sync --> queue[BullMQ]
  queue --> expo[Expo]
  phone[Світло] --> api[HTTP /api/v1]
  api --> db
  api --> queue
```

`GET /api/v1/schedules` returns the queues inside a date window. The default window is today through the next six days in Europe/Kyiv. `from` and `to` (`YYYY-MM-DD`) move it. The longest window is 31 days.

`GET /api/v1/schedules/1.1?date=2026-12-04` returns one queue for one day, including a day outside that window. Queue numbers are `1.1` through `6.2`. The response is intervals such as `09:30`–`12:30`.

## Stack

NestJS 12, TypeORM, PostgreSQL 17, Redis 7, BullMQ, Zod, and Vitest. The project is ESM.

## Contract

The NestJS code is the source of the OpenAPI document in `openapi/openapi.json`. The mobile app generates its typed client and Zod schemas from that file.

```bash
npm run openapi:generate
```

`npm run openapi:check` fails when the saved document no longer matches the routes.

On a pull request, CI compares the document with the released contract and regenerates the mobile app against the spec in that pull request. A published release uploads the same document as `@ivanpavlenk/svitlo-api-contract`.

## Run

Use Node 24. PostgreSQL 17 and Redis 7 come from Docker.

```bash
npm ci
cp .env.example .env
docker compose up -d postgres redis
npm run migration:run
npm run start:dev
```

Fill in the database, Redis, Alerts Energy, Google, and JWT values. `JWT_ACCESS_SECRET` is at least 64 characters.

From the host, Postgres is published on `DB_PORT`. Use `5433` when `5432` is already taken. The API container uses `DB_HOST=postgres` and `DB_PORT=5432`. Redis on the host is `127.0.0.1:6379`. Inside the API container it is `redis`.

`npm run build && npm run start:prod` runs the compiled app. `docker compose up --build` runs the API, Postgres, and Redis together.

Migrations are a release step. The process does not apply them on startup. `npm run sync:schedules` runs one sync outside the five-minute timer.

Each IP address gets 60 requests per minute. Sign-in, refresh, and logout get 10. Health checks are not counted.

## Hooks

`npm ci` runs `prepare`, which installs Husky.

**pre-commit** applies lint fixes, stages updates under `src` and `test`, then runs the unit tests and the OpenAPI check. End-to-end tests stay on CI.

**commit-msg** checks the message with commitlint against [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat: return the next six days of schedules
fix: renew the schedule lock with a single update
```

`feat` and `fix` bump the version. `ci`, `chore`, `docs`, `refactor`, and `test` are valid and do not bump it. `npm run release` writes the changelog, commits it, and tags the version.

## Checks

On every push and pull request, GitHub Actions:

1. installs from `package-lock.json`
2. runs the migrations
3. runs the unit tests
4. runs the HTTP tests and the contract tests
5. checks that `openapi/openapi.json` matches the application

Unit tests do not need Postgres or Redis. The HTTP tests do.
