// Run with node benchmarks/restore.js on Windows with 6 GB free.
import { open } from "../server/data.js";
import { snapshot, restore } from "../server/backup.js";
import { mkdtempSync, rmSync, statSync, statfsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const { bavail, bsize } = statfsSync(tmpdir());
assert.ok(bavail * bsize > 6e9);
const dir = mkdtempSync(join(tmpdir(), "life-restore-"));
const db = open(join(dir, "db.sqlite"));
try {
  db.exec("BEGIN");
  const insert = db.prepare(
    "INSERT INTO packages(archive) VALUES (zeroblob(10000000))",
  );
  for (let i = 0; i < 99; i++) insert.run();
  db.exec("COMMIT");
  const id = snapshot(db);
  db.exec("DELETE FROM packages");
  const start = performance.now();
  restore(db, id);
  const elapsed = performance.now() - start;
  console.log({
    size: statSync(join(dir, "backups", id)).size,
    restoreMs: elapsed,
  });
  assert.equal(
    db.prepare("SELECT sum(length(archive)) n FROM packages").get().n,
    990000000,
  );
  assert.ok(elapsed < 300000);
} finally {
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
