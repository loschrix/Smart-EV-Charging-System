/** Not the developer port, so tests can never touch development data. */
export const TEST_DATABASE_PORT = 54391;

export const TEST_DATABASE_URL = `postgresql://postgres:postgres@localhost:${TEST_DATABASE_PORT}/clearcharge_test`;
