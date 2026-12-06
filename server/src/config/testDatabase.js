import mongoose from "mongoose";

// Only this database is allowed for tests and seed operations.
export const TEST_DB_NAME = "hirehub_test";

// Read and validate the test database URI.
export function getTestDatabaseUri() {
  const testUri = process.env.MONGO_TEST_URI;

  if (!testUri) {
    throw new Error(
      "MONGO_TEST_URI is not set. Refusing to run. Add it to .env, for example: mongodb://127.0.0.1:27017/" +
        TEST_DB_NAME,
    );
  }

  // Extract the database name from the MongoDB URI.
  const withoutOptions = testUri.split("?")[0];

  const match = withoutOptions.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)$/);

  const databaseName = match ? match[1] : "";

  if (databaseName !== TEST_DB_NAME) {
    throw new Error(
      'MONGO_TEST_URI must use the database "' +
        TEST_DB_NAME +
        '" (found "' +
        databaseName +
        '"). Refusing to run.',
    );
  }

  return testUri;
}

// Confirm the actual connected database before deleting data.
export function assertConnectedToTestDatabase() {
  const connectedName = mongoose.connection.name;

  if (mongoose.connection.readyState !== 1 || connectedName !== TEST_DB_NAME) {
    throw new Error(
      'Refusing to delete data: connected database is "' +
        connectedName +
        '", but only "' +
        TEST_DB_NAME +
        '" is allowed.',
    );
  }
}
