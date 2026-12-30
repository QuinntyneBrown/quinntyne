import { createHash } from "node:crypto";
export function initializeAudit(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY, at TEXT NOT NULL, operation TEXT NOT NULL, digest TEXT NOT NULL
  );
  CREATE TRIGGER IF NOT EXISTS no_activity_update BEFORE UPDATE ON activity
    BEGIN SELECT RAISE(ABORT,'Append only'); END;
  CREATE TRIGGER IF NOT EXISTS no_activity_delete BEFORE DELETE ON activity
    BEGIN SELECT RAISE(ABORT,'Append only'); END;`);
}
function digest(previous, id, at, operation) {
  return createHash("sha256")
    .update(JSON.stringify([previous, id, at, operation]))
    .digest("hex");
}
export function log(db, operation) {
  const last = db
    .prepare("SELECT id,digest FROM activity ORDER BY id DESC LIMIT 1")
    .get();
  const id = (last?.id || 0) + 1;
  const at = new Date().toISOString();
  db.prepare("INSERT INTO activity VALUES (?,?,?,?)").run(
    id,
    at,
    operation,
    digest(last?.digest, id, at, operation),
  );
}
export function activity(db) {
  const rows = db.prepare("SELECT * FROM activity ORDER BY id").all();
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
