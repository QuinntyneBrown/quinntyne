import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { DEFAULT_TEST_DATABASE_URL, ensureDatabase } from "../server/db.js";

test("L2-091 AC3: concurrent verification clients initialize one fresh database", async (t) => {
  const url = new URL(DEFAULT_TEST_DATABASE_URL);
  url.pathname = "/postgres";
  url.searchParams.delete("schema");
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  t.after(() => admin.end());
  const role = await admin.query("SELECT rolcreatedb OR rolsuper AS allowed FROM pg_roles WHERE rolname = current_user");
  if (!role.rows[0].allowed) return t.skip("requires CREATEDB");
  const name = "verify_" + randomBytes(12).toString("hex");
  url.pathname = "/" + name;
  try {
    // Distinct connections bypass the process-local promise cache.
    const results = await Promise.allSettled(Array.from({ length: 4 }, (_, i) => {
      url.searchParams.set("application_name", "audit_" + i);
      return ensureDatabase(url.href);
    }));
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
    }
    const db = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    assert.equal(db.rowCount, 1);
  } finally {
    await admin.query('DROP DATABASE IF EXISTS "' + name + '"');
  }
});
