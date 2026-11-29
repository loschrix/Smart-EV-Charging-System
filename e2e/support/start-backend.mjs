// Starts a throwaway PostgreSQL, applies the real migrations and seed, then runs the built backend.
import { execSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

// A fixed port would stay blocked by a database that an interrupted run left behind.
const probe = createServer().listen(0);
await once(probe, 'listening');
const { port } = probe.address();
probe.close();
await once(probe, 'close');

const DATABASE_URL = `postgresql://postgres:postgres@localhost:${port}/clearcharge_e2e`;

const postgres = new EmbeddedPostgres({
  databaseDir: mkdtempSync(join(tmpdir(), 'clearcharge-e2e-')),
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: false,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => undefined,
});
await postgres.initialise();
await postgres.start();
await postgres.createDatabase('clearcharge_e2e');

const options = {
  cwd: fileURLToPath(new URL('../../apps/backend', import.meta.url)),
  env: { ...process.env, DATABASE_URL, DIRECT_DATABASE_URL: DATABASE_URL },
  stdio: 'inherit',
};
execSync('pnpm prisma migrate deploy', options);
execSync('pnpm prisma db seed', options);

const backend = spawn(process.execPath, ['dist/main.js'], options);
const stop = async () => {
  backend.kill();
  await postgres.stop();
  process.exit();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
backend.on('exit', stop);
