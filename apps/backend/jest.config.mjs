export default {
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: String.raw`.*\.spec\.ts$`,
  roots: ['<rootDir>/src', '<rootDir>/test'],
  transform: { [String.raw`\.ts$`]: 'ts-jest' },
  globalSetup: '<rootDir>/test/support/global-setup.ts',
  globalTeardown: '<rootDir>/test/support/global-teardown.ts',
  testTimeout: 30_000,
};
