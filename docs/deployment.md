# Deployment

The app runs on Neon, Render and Vercel:

- app: https://smart-ev-charging-system-nine.vercel.app
- API: https://clearcharge-api.onrender.com/api/health

Render and Vercel deploy every push to `main`. The steps below repeat the setup from scratch.
All services have free plans.

## 1. GitHub

Create an empty repository, then:

```bash
git remote add origin https://github.com/<you>/<repository>.git
git push -u origin main
```

## 2. Database: Neon

1. Create a project in the region closest to the backend (Frankfurt).
2. Copy two connection strings:
   - **pooled** (host contains `-pooler`) for `DATABASE_URL`,
   - **direct** for `DIRECT_DATABASE_URL`, because migrations need a session of their own.

The migrations enable the `btree_gist` extension and set the database time zone to UTC. The default
Neon role may do both.

## 3. Backend: Render

1. **New > Blueprint**, choose the repository. Render reads [`render.yaml`](../render.yaml).
2. Fill in `DATABASE_URL`, `DIRECT_DATABASE_URL` and `CORS_ORIGINS` (the Vercel address from step 4;
   a placeholder is fine at first).
3. After the deploy `https://<service>.onrender.com/api/health` answers `{"data":{"status":"ok"}}`.

Migrations and the seed run in every build and are safe to repeat.

## 4. Frontend: Vercel

1. **Add New > Project**, choose the repository.
2. Set **Root Directory** to `apps/frontend`. Vercel detects Vite and the pnpm workspace.
3. Add `VITE_API_URL=https://<service>.onrender.com` (no `/api`, no trailing slash).
4. Deploy, then put the final Vercel address into `CORS_ORIGINS` on Render. Several addresses are
   separated by commas.

`VITE_API_URL` is built into the files, so changing it needs a new deploy.

## 5. Check

1. The dashboard shows numbers.
2. A reservation survives a page reload.
3. The same slot in a private window is refused.
4. Opening `/reservations` directly works (the rewrite in `vercel.json`).

The free Render plan sleeps when idle, so the first request can take about a minute.
