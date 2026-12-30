import { createHash } from "node:crypto";

export async function initializeAudit(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY,
      at TEXT NOT NULL,
      operation TEXT NOT NULL,
      digest TEXT NOT NULL
    );
    CREATE OR REPLACE FUNCTION reject_activity_mutation()
    RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'Append only';
    END;
    $$ LANGUAGE plpgsql;
    DROP TRIGGER IF EXISTS no_activity_update ON activity;
    CREATE TRIGGER no_activity_update
      BEFORE UPDATE ON activity
      FOR EACH ROW EXECUTE FUNCTION reject_activity_mutation();
    DROP TRIGGER IF EXISTS no_activity_delete ON activity;
    CREATE TRIGGER no_activity_delete
      BEFORE DELETE ON activity
      FOR EACH ROW EXECUTE FUNCTION reject_activity_mutation();
  `);
}

function digest(previous, id, at, operation) {
  return createHash("sha256")
    .update(JSON.stringify([previous, id, at, operation]))
    .digest("hex");
}

async function writeLog(conn, operation) {
  await conn.query(
    "SELECT pg_advisory_xact_lock(hashtext(current_schema() || ':activity'))",
  );
  const last = await conn.one(
    "SELECT id, digest FROM activity ORDER BY id DESC LIMIT 1",
  );
  const id = (last?.id || 0) + 1;
  const at = new Date().toISOString();
  await conn.query(
    "INSERT INTO activity(id, at, operation, digest) VALUES ($1, $2, $3, $4)",
    [id, at, operation, digest(last?.digest, id, at, operation)],
  );
}

export async function log(db, operation) {
  if (db.isTransaction) {
    return writeLog(db, operation);
  }
  return db.transaction((tx) => writeLog(tx, operation));
}

export async function activity(db) {
  const rows = await db.all("SELECT * FROM activity ORDER BY id");
  let previous;
  for (const [index, row] of rows.entries()) {
    if (
      row.id !== index + 1 ||
      row.digest !== digest(previous, row.id, row.at, row.operation)
    )
      throw Error("Audit integrity failure");
    previous = row.digest;
  }
  return rows.reverse();
}
