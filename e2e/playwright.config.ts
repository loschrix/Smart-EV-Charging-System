import { defineConfig, devices } from '@playwright/test';

const FRONTEND_URL = 'http://localhost:4174';
const API_URL = 'http://localhost:3100';
const ENERGY_URL = 'http://localhost:4010';

/** Real frontend, backend and PostgreSQL. Only the external energy API is simulated. */
export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: FRONTEND_URL, locale: 'en-GB', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'phone', use: devices['Pixel 7'], testMatch: 'layout.spec.ts' },
  ],
  webServer: [
    {
      command: 'node support/energy-api.mjs',
      url: `${ENERGY_URL}/health`,
      env: { PORT: '4010' },
    },
    {
      command: 'node support/start-backend.mjs',
      url: `${API_URL}/api/health`,
      timeout: 60_000,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
      env: { PORT: '3100', CARBON_INTENSITY_BASE_URL: ENERGY_URL },
    },
    {
      command: 'pnpm --filter @clearcharge/frontend preview --port 4174 --strictPort',
      url: FRONTEND_URL,
      env: { API_PROXY_TARGET: API_URL },
    },
  ],
});
