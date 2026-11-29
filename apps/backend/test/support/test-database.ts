import { execSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { type AddressInfo, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

/** A fixed port would stay blocked by a database that an interrupted run left behind. */
async function findFreePort(): Promise<number> {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, 'close');
  return port;
}

/** Starts a throwaway PostgreSQL with the real migrations and the real seed applied. */
export async function startTestDatabase(): Promise<EmbeddedPostgres> {
  const port = await findFreePort();
  const databaseUrl = `postgresql://postgres:postgres@localhost:${port}/clearcharge_test`;
  const postgres = new EmbeddedPostgres({
    databaseDir: mkdtempSync(join(tmpdir(), 'clearcharge-test-')),
    user: 'postgres',
    password: 'postgres',
    port,
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => undefined,
  });
  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase('clearcharge_test');

  const options = {
    cwd: resolve(__dirname, '../..'),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      DIRECT_DATABASE_URL: databaseUrl,
    },
    stdio: 'pipe' as const,
  };
  execSync('pnpm prisma migrate deploy', options);
  execSync('pnpm prisma db seed', options);
  // Test workers inherit the environment of this process.
  process.env.DATABASE_URL = databaseUrl;
  return postgres;
}
