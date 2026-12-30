import {
  DEFAULT_DATABASE_URL,
  DEFAULT_TEST_DATABASE_URL,
  ensureDatabase,
  resetDatabase,
} from "../apps/workspace/server/db.js";
import { open } from "../apps/workspace/server/data.js";

const isReset = process.argv.includes("--reset");

try {
  if (isReset) {
    console.log(`Resetting database: ${DEFAULT_DATABASE_URL}`);
    await resetDatabase(DEFAULT_DATABASE_URL);
  } else {
    await ensureDatabase(DEFAULT_DATABASE_URL);
  }
  await ensureDatabase(DEFAULT_TEST_DATABASE_URL);

  const db = await open(DEFAULT_DATABASE_URL);
  try {
    await db.one("SELECT 1 AS ok");
  } finally {
    await db.close();
  }
  console.log("PostgreSQL databases ready:");
  console.log(`  - workspace: ${DEFAULT_DATABASE_URL}`);
  console.log(`  - test:      ${DEFAULT_TEST_DATABASE_URL}`);
} catch (error) {
  console.error("Failed to connect or initialize PostgreSQL:", error.message);
  console.error(
    "Ensure local PostgreSQL is running (e.g. `brew services start postgresql@16`).",
  );
  process.exit(1);
}
