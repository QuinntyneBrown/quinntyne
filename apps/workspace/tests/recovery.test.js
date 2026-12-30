// Acceptance Test
// Traces to: L2-057, L2-068, L2-072, L2-073
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { open } from "../server/data.js";
import { snapshot, restore } from "../server/backup.js";
import { store } from "../server/store.js";
import { DEFAULT_TEST_DATABASE_URL, dropSchema } from "../server/db.js";
import {
  backupAccount,
  clearSecretKey,
  protectionAccount,
} from "../server/private.js";
import { browser } from "./browser.js";

test("restore rejects corruption and recovers local state", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-recovery-"));
  const schema = `t_rec_${randomBytes(6).toString("hex")}`;
  const db = await open({
    connectionString: DEFAULT_TEST_DATABASE_URL,
    schema,
    persistent: true,
    storageDir: dir,
  });
  t.after(async () => {
    clearSecretKey(protectionAccount(db));
    clearSecretKey(backupAccount(db));
    await db.close();
    await dropSchema(DEFAULT_TEST_DATABASE_URL, schema).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  });

  const records = store(db, "bots");
  await records.add({ name: "Shutter" });
  await db.query("INSERT INTO tasks(title) VALUES ($1)", ["Private task"]);
  const id = await snapshot(db);
  const file = join(dir, "backups", id);
  const bytes = readFileSync(file);
  assert.ok(!bytes.includes("Private task"));

  await db.exec("DELETE FROM tasks");
  const damaged = Buffer.from(bytes);
  damaged[damaged.length - 1] ^= 1;
  writeFileSync(file, damaged);
  await assert.rejects(() => restore(db, id), /checksum/i);
  assert.equal(
    Number((await db.one("SELECT count(*) AS n FROM tasks")).n),
    0,
  );

  writeFileSync(file, bytes);
  await restore(db, id);
  assert.equal(
    (await db.one("SELECT title FROM tasks LIMIT 1")).title,
    "Private task",
  );
  assert.equal((await records.all())[0].name, "Shutter");
});

test("health refresh, isolated recovery failure and preferences", async (t) => {
  const p = await browser(t);
  await p.route("**/api/backups", (r) => r.abort(), { times: 1 });
  await p.goto("/health");
  await p.getByText("Local database", { exact: true }).waitFor();
  await p.getByText("Retry").click();
  await p.getByText("Refresh", { exact: true }).click();
  await p.getByText("Service status refreshed").waitFor();
  await p.getByText("Backup settings").click();
  await p.getByText("Policy", { exact: true }).click();
  await p.getByText("Keep private records out of prompts").waitFor();
  await p.getByText("Workspace", { exact: true }).last().click();
  await p.getByLabel("Display name").fill("Alex");
  await p.getByText("Save preferences").click();
  await p.getByText("Preferences saved").waitFor();
  await p.reload();
  await p.getByText("Workspace", { exact: true }).last().click();
  assert.equal(await p.getByLabel("Display name").inputValue(), "Alex");
});
