import './global-setup';

export default async function globalTeardown() {
  await globalThis.testPostgres?.stop();
}
