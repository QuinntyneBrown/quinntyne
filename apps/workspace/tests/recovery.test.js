// Acceptance Test
// Traces to: L2-057, L2-068, L2-072, L2-073
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { open } from "../server/data.js";
import { snapshot, restore } from "../server/backup.js";
import { store } from "../server/store.js";
import { browser } from "./browser.js";

test(
  "restore rejects corruption and recovers local state",
  { skip: process.platform !== "win32" },
  (t) => {
    const dir = mkdtempSync(join(tmpdir(), "life-recovery-"));
    const db = open(join(dir, "workspace.sqlite"));
    t.after(() => {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    });
    const records = store(db, "bots");
    records.add({ name: "Shutter" });
    db.exec("INSERT INTO tasks(title) VALUES ('Private task')");
    const id = snapshot(db);
    const file = join(dir, "backups", id);
    const bytes = readFileSync(file);
    assert.ok(!bytes.includes("Private task"));
    db.exec("DELETE FROM tasks");
    const damaged = Buffer.from(bytes);
    damaged[damaged.length - 1] ^= 1;
    writeFileSync(file, damaged);
    assert.throws(() => restore(db, id), /checksum/i);
    assert.equal(db.prepare("SELECT count(*) n FROM tasks").get().n, 0);
    writeFileSync(file, bytes);
    restore(db, id);
    assert.equal(
      db.prepare("SELECT title FROM tasks").get().title,
      "Private task",
    );
    assert.equal(records.all()[0].name, "Shutter");
  },
);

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
