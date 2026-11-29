# Tasks

Scope comes from the Codibly IT Academy 2026 assignment.

## Architecture plan

- pnpm monorepo: `apps/frontend` (React), `apps/backend` (NestJS), `packages/shared` (API contract), `e2e` (Playwright).
- PostgreSQL through Prisma. Overlaps are prevented by a database exclusion constraint.
- The frontend only talks to our backend; the Carbon Intensity API is hidden behind one client.

## Risks found while planning

- [x] The API returns one extra interval before `from`, so responses must be filtered.
- [x] The forecast ends about 48 h ahead, so "the day after tomorrow" is normally partial.
- [x] Summer time: GB days start at 23:00 UTC and can have 46 or 50 intervals.
- [x] Concurrent inserts under an exclusion constraint can deadlock, so lock the station row first.

## Required

- [ ] Phase 1: monorepo, tooling
- [ ] Phase 2: PostgreSQL schema, migration, seed (4 stations), backend foundation
- [ ] Phase 3: energy mix for 3 days, best charging window 1-6 h, tests
- [ ] Phase 4: stations API, reservations API, conflict prevention, tests
- [ ] Phase 5: dashboard, energy mix, best time, reservations, calendar, tests
- [ ] Phase 6: lint, types, builds, E2E
- [ ] Phase 8: README, deployment configuration
- [ ] Deployment to Vercel, Render and Neon (needs the owner's credentials)

## Optional extras

- [ ] Dark mode
- [ ] Polish and English
- [ ] CSV export
- [ ] Calendar (.ics) export
- [ ] Day comparison and clean-share timeline
- [ ] Responsive layout
- [ ] Dashboard statistics
