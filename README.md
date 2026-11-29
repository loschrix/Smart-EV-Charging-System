# ⚡ ClearCharge

[![Live app](https://img.shields.io/badge/Live_app-Vercel-black)](https://smart-ev-charging-system-nine.vercel.app)
[![API](https://img.shields.io/badge/API-Swagger-85ea2d)](https://clearcharge-api.onrender.com/api/docs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![NestJS](https://img.shields.io/badge/NestJS-11-e0234e)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169e1)

Web app for electric car drivers. It shows how green Great Britain's electricity is today and over
the next two days, finds the cleanest time to charge, and lets you reserve a charging station.

Built for the Codibly IT Academy 2026 recruitment assignment.

<p align="center">
  <img src="docs/demo.gif" alt="From the dashboard through the energy mix and the best charging window to a reservation, its calendar entry and its cancellation, in dark mode and in Polish" width="900" />
  <br>
  <em>Recorded on the live app with real forecast data.</em>
</p>

| What              | Address                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------- |
| App               | [smart-ev-charging-system-nine.vercel.app](https://smart-ev-charging-system-nine.vercel.app) |
| API documentation | [clearcharge-api.onrender.com/api/docs](https://clearcharge-api.onrender.com/api/docs)       |

The free backend plan sleeps when idle, so **the first visit can take up to a minute**.

## Screenshots

| Dashboard                                    | Best charging time                                   |
| -------------------------------------------- | ---------------------------------------------------- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Best charging time](docs/screenshots/charging.png) |

| Energy mix, dark mode, Polish                      | Reservations                                       |
| -------------------------------------------------- | -------------------------------------------------- |
| ![Energy mix](docs/screenshots/energy-dark-pl.png) | ![Reservations](docs/screenshots/reservations.png) |

## Assignment requirements

| Requirement                                                                | Where and how                                                                                                        |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| TypeScript frontend and Node.js backend as separate applications, monorepo | [`apps/frontend`](apps/frontend), [`apps/backend`](apps/backend)                                                     |
| Relational database in the cloud                                           | PostgreSQL on Neon                                                                                                   |
| Average share of every source and of clean energy for three days           | [`daily-mix.ts`](apps/backend/src/energy/domain/daily-mix.ts)                                                        |
| Best window, 1 to 6 full hours, over two days, may cross midnight          | [`best-window.ts`](apps/backend/src/energy/domain/best-window.ts)                                                    |
| At least 3 stations, seeded, available from the API                        | 4 stations in [`seed.ts`](apps/backend/prisma/seed.ts), `GET /api/chargers`                                          |
| Reserve a chosen station, view and cancel reservations                     | [`reservations.service.ts`](apps/backend/src/reservations/reservations.service.ts)                                   |
| Not in the past, 1 to 6 full hours                                         | Checked in the form and in the API; the duration also in the database                                                |
| No overlaps on one station, different stations independent                 | [Exclusion constraint](apps/backend/prisma/migrations/20261129130000_prevent_overlapping_reservations/migration.sql) |
| Three days shown so that the cleanest one is obvious                       | Dashboard and Energy mix: badge, ribbon, comparison with today                                                       |
| Clear result of the best window                                            | Best time: start, end, share, reason, chart                                                                          |
| Reservation form, list with cancelling, calendar, clear messages           | Reservations                                                                                                         |
| Incomplete or unavailable external API handled                             | [Incomplete data](#energy-calculations)                                                                              |
| Backend and frontend tests, choice explained                               | [Tests](#tests)                                                                                                      |
| Deployed                                                                   | Links above                                                                                                          |
| README with local setup, decisions and extras                              | [Run it locally](#run-it-locally), [Decisions](#decisions), [Extras](#extras)                                        |

## Run it locally

You need Node.js 22.12 or newer. **Docker and an installed PostgreSQL are not needed.**

```bash
corepack enable
pnpm install
cp apps/backend/.env.example apps/backend/.env

pnpm db:start      # terminal 1: a real PostgreSQL from npm, data stays in .postgres/
pnpm db:migrate    # terminal 2
pnpm db:seed
pnpm dev
```

- App: http://localhost:5173
- API documentation (Swagger): http://localhost:3000/api/docs

One application at a time: `pnpm --filter @clearcharge/backend dev` or
`pnpm --filter @clearcharge/frontend dev`. Any PostgreSQL works, set `DATABASE_URL` in
`apps/backend/.env`.

### Checks

```bash
pnpm lint
pnpm typecheck
pnpm test          # backend and frontend
pnpm build

pnpm --filter @clearcharge/e2e exec playwright install chromium   # once
pnpm test:e2e
```

### Environment variables

| Variable                      | App      | Meaning                                                                |
| ----------------------------- | -------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`                | backend  | PostgreSQL connection, required                                        |
| `DIRECT_DATABASE_URL`         | backend  | Non-pooled connection for migrations, defaults to `DATABASE_URL`       |
| `PORT`                        | backend  | Default `3000`                                                         |
| `CORS_ORIGINS`                | backend  | Origins allowed to call the API, separated by commas. Empty means none |
| `CARBON_INTENSITY_BASE_URL`   | backend  | Default `https://api.carbonintensity.org.uk`                           |
| `CARBON_INTENSITY_TIMEOUT_MS` | backend  | Default `8000`                                                         |
| `VITE_API_URL`                | frontend | Backend origin. Empty when both share one origin                       |

## Architecture

```
apps/frontend     React 19, Vite, Tailwind, shadcn-style components, TanStack Query
apps/backend      NestJS 11, Prisma 7, PostgreSQL
  src/energy        carbon-intensity/ (external API), domain/ (pure calculations), service, controller
  src/reservations  controller, service (rules), repository (SQL and locking)
  src/chargers, src/health, src/common, src/config
  prisma/           schema, migrations, seed
packages/shared   API contract: types, Zod schemas, error codes, list of clean sources
e2e               Playwright
docs              deployment guide, screenshots
```

The frontend talks only to our backend. Requests flow controller → service → repository or external
client. `energy/domain` has no framework code, which makes the calculations easy to test.

### API

| Method | Path                                  | Result                                              |
| ------ | ------------------------------------- | --------------------------------------------------- |
| GET    | `/api/energy/mix`                     | Three days, the current half hour, the cleanest day |
| GET    | `/api/energy/best-window?duration=3`  | The cleanest window                                 |
| GET    | `/api/chargers`                       | Charging stations                                   |
| GET    | `/api/reservations`                   | Reservations of this user                           |
| GET    | `/api/reservations/occupancy?from&to` | Booked slots of everyone, without owners            |
| POST   | `/api/reservations`                   | Create                                              |
| DELETE | `/api/reservations/:id`               | Cancel                                              |
| GET    | `/api/health`                         | API and database health                             |

Success is always `{ "data": … }`, failure `{ "error": { "code", "message", "details"? } }`. The
code is stable, so the frontend translates it. Statuses: `400` invalid data, `404` not found, `409`
conflict, `422` forecast too short, `502`/`503` energy provider, `500` unexpected.

## Energy calculations

Data comes from the [Carbon Intensity API](https://carbon-intensity.github.io/api-definitions/#get-generation-from-to)
in half-hour intervals.

**Clean energy** is the sum of biomass, nuclear, hydro, wind and solar. A **daily average** is the
mean over the available intervals. Rounding happens only in the response.

**What the API really returns**, found by testing it:

- It adds one interval _before_ the requested start. It is filtered out.
- The forecast ends about 48 hours ahead, so the day after tomorrow is normally incomplete.

**Incomplete data** is never counted as zero:

- Every day carries `coverage` (`available` of `expected`) and the interface says when it is partial.
- A day without data is `null`, not `0`.
- An interval is dropped when it is malformed, does not last 30 minutes, or its shares do not add
  up to 100 % (± 1 for rounding). The rest of the response is still used.
- A day needs at least half of its intervals to be called the cleanest. A few night hours without
  solar would be an unfair comparison.
- An unknown fuel counts as "other", so it is not clean.

When the provider fails, the request is repeated once, then the API answers `503` (or `502` for
unreadable data). Good answers are cached for 5 minutes, failures are not.

**Days** are calendar days in Great Britain (`Europe/London`). When the clocks change, a day has 46
or 50 intervals, and the code expects that.

### Best charging window

"The next two days" means tomorrow and the day after tomorrow, as far as the forecast reaches.

A sliding window of `hours × 2` intervals moves over the forecast. Adding the interval that enters
and subtracting the one that leaves makes it O(n). Midnight is nothing special, so a window can
cross it. A gap in the data restarts the window, so a result never spans missing hours. Equal
windows resolve to the earliest. When nothing fits, the API answers `422` instead of guessing.

## Reservations

### Database

```
users              id, created_at
charging_stations  id, code (unique), name, location, description, power_kw, connector_type, created_at
reservations       id, charging_station_id → charging_stations, user_id → users,
                   start_time, end_time, status (ACTIVE | CANCELLED), created_at, updated_at
```

- Times are `timestamptz`. The database time zone is pinned to UTC by a migration: the Prisma
  adapter sends timestamps without an offset, so a server in another zone would shift every
  reservation. A test reads the stored value with raw SQL to guard this.
- Cancelling changes the status and keeps the history.
- Foreign keys use `RESTRICT`, so a station with reservations cannot disappear.

### How conflicts are prevented

Checking before inserting is not enough: two requests can both find the slot free. Therefore:

1. An **exclusion constraint** in PostgreSQL forbids overlapping active reservations of one station.
   The range is half-open, so 10–12 and 12–14 fit together. Cancelled rows are outside it.
2. Creating **locks the station row** in a transaction, so concurrent attempts queue instead of
   deadlocking on the constraint. Other stations are not affected.
3. A `CHECK` constraint allows only 1 to 6 full hours.

A test sends 12 simultaneous requests and expects exactly one to succeed.

### Identity

There are no accounts. The browser creates a random UUID and sends it as `x-user-id`. This separates
drivers, but it **is not authentication**: whoever knows the UUID can act as that driver. The API
never reveals it. Adding real accounts means replacing `CurrentUserId` in the backend and
`identity.ts` in the frontend.

## Decisions

| Decision                                                | Reason                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Monorepo with a shared contract                         | Types, limits and error codes exist once for both applications                                 |
| PostgreSQL exclusion constraint                         | Correct under concurrency, with any client                                                     |
| "Two consecutive days" means tomorrow and the day after | The assignment says _two consecutive days_ of forecast. Today is already partly past           |
| `DELETE` changes the status instead of removing the row | The slot is free at once and the driver keeps a history                                        |
| NestJS                                                  | Clear modules and layers, dependency injection, Swagger                                        |
| Prisma with hand-written SQL where needed               | Typed queries, while constraints stay in plain SQL migrations                                  |
| TanStack Query                                          | Caching, retries and refreshing after a change without own state code                          |
| FullCalendar, Recharts                                  | Mature calendar with time zones, charts that follow the theme                                  |
| Native selects, radio buttons and date input            | Accessible and good on phones without extra code                                               |
| Neon, Render, Vercel                                    | Free plans and a deploy on every push                                                          |
| Zod for validation                                      | One schema validates requests, types the form and documents Swagger                            |
| UK time everywhere                                      | Stations and the forecast are in Great Britain. A driver in Poland sees the hour on site       |
| Start on any minute in the API, half hours in the form  | The assignment limits only the duration. Half hours match the forecast                         |
| Calendar starts today                                   | Past days cannot be booked                                                                     |
| `embedded-postgres`                                     | Tests and local work use a real PostgreSQL without Docker. SQLite has no exclusion constraints |
| NestJS 11, TypeScript 5.9, Prisma 7                     | Newest versions that work with Jest and typescript-eslint and are stable                       |

## Tests

Tests focus on what would hurt users when wrong:

- **Calculations** (unit): clean share, averages, gaps, clock changes, windows of 1 to 6 hours,
  midnight, ties, comparison with a brute-force search.
- **Energy API** (integration): a fake provider returns broken data, errors, timeouts and
  disconnections.
- **Reservations** (integration on real PostgreSQL): every overlap, concurrency, cancelling,
  rebooking, foreign reservations, constraints without the service.
- **Frontend**: the whole app with only the network replaced, so tests follow what a user sees.
- **E2E**: real frontend, backend and database. Only the energy provider is simulated. Every page is
  also checked on a phone screen.

## Extras

- Dark mode, remembered, without a flash on load
- Polish and English
- CSV and calendar (`.ics`) export
- "Reserve this window" fills in the reservation form
- Half-hour ribbon for every day, clean share timeline, comparison with today
- Explanation why a window was chosen
- Everyone's occupied slots in the calendar, without owners
- Colour-blind safe chart palette, numbers also in a table, keyboard and screen reader support
- Dashboard statistics
- An explanation when the server takes long to wake up
- Responsive layout with a bottom bar on phones

## Known limitations

- No authentication, see [Identity](#identity). Clearing browser data loses access to reservations.
- No rate limiting, so a script could fill the calendar.
- The free backend plan sleeps when idle. The app explains the wait.
- The cache lives in memory, so every backend instance has its own.
- In the hour repeated in October the form always means the first one.
- Reservations cannot be edited. Cancel and book again.
