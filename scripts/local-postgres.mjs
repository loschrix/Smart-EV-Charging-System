// Runs a real PostgreSQL without Docker. Ctrl+C stops it; data stays in .postgres/.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const databaseDir = fileURLToPath(new URL('../.postgres', import.meta.url));
const postgres = new EmbeddedPostgres({
  databaseDir,
  user: 'postgres',
  password: 'postgres',
  port: 5433,
  persistent: true,
  // Windows otherwise picks a locale code page that cannot store UTF-8.
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

const isFirstRun = !existsSync(databaseDir);
if (isFirstRun) await postgres.initialise();
await postgres.start();
if (isFirstRun) await postgres.createDatabase('clearcharge');

console.log('PostgreSQL ready: postgresql://postgres:postgres@localhost:5433/clearcharge');
