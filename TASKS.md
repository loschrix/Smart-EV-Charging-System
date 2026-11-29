# Tasks

Scope comes from the Codibly IT Academy 2026 assignment. Decisions are explained in
[README.md](README.md).

## Required

- [x] React + TypeScript frontend as a separate application
- [x] NestJS + TypeScript backend as a separate application
- [x] PostgreSQL schema, migrations, seed with 4 stations
- [x] Carbon Intensity API integration with validation, retry and timeout
- [x] Energy mix for three days, missing intervals reported
- [x] Best charging window, 1 to 6 h, across midnight
- [x] Reservations: create, view, cancel, stored in the database
- [x] Past and overlapping reservations rejected, safe under concurrency
- [x] Different stations at the same time
- [x] Dashboard, energy mix, best time and reservations pages
- [x] Calendar with booked slots
- [x] Understandable error messages, loading and empty states
- [x] Backend, frontend and E2E tests
- [x] Swagger, health check, CORS
- [x] README with decisions
- [x] Deployment configuration

## Remaining, needs the owner's accounts

- [ ] Push to GitHub
- [ ] Neon database, Render backend, Vercel frontend: [docs/deployment.md](docs/deployment.md)
- [ ] Put the live address into README.md

## Optional extras

- [x] Dark mode
- [x] Polish and English
- [x] CSV export
- [x] Calendar (.ics) export
- [x] Day comparison and clean share timeline
- [x] Responsive layout
- [x] Dashboard statistics
- [x] Booking straight from the best window

## Risks found and handled

- [x] The API returns one extra interval before `from`
- [x] The forecast ends about 48 h ahead, so the last day is partial
- [x] Summer time: GB days start at 23:00 UTC and can have 46 or 50 intervals
- [x] Concurrent inserts under an exclusion constraint can deadlock
- [x] The Prisma adapter shifts timestamps when the database is not in UTC
