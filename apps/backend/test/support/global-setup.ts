import type EmbeddedPostgres from 'embedded-postgres';
import { startTestDatabase } from './test-database';

declare global {
  var testPostgres: EmbeddedPostgres | undefined;
}

export default async function globalSetup() {
  globalThis.testPostgres = await startTestDatabase();
}
