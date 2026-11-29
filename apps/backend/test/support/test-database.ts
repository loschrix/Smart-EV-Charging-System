import { execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { TEST_DATABASE_PORT, TEST_DATABASE_URL } from './test-database-url';

/** Starts a throwaway PostgreSQL with the real migrations and the real seed applied. */
export async function startTestDatabase(): Promise<EmbeddedPostgres> {
  const postgres = new EmbeddedPostgres({
    databaseDir: mkdtempSync(join(tmpdir(), 'clearcharge-test-')),
    user: 'postgres',
    password: 'postgres',
    port: TEST_DATABASE_PORT,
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
      DATABASE_URL: TEST_DATABASE_URL,
      DIRECT_DATABASE_URL: TEST_DATABASE_URL,
    },
    stdio: 'pipe' as const,
  };
  execSync('pnpm prisma migrate deploy', options);
  execSync('pnpm prisma db seed', options);
  return postgres;
}
