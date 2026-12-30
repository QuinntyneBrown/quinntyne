// Acceptance Test
// Traces to: L2-062, L2-057
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, parse } from "node:path";
import { browser } from "./browser.js";
import { open } from "../server/data.js";
import { stage, approve, confine } from "../server/roots.js";

test("reject unapproved, sensitive, traversal and linked outside paths", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-roots-"));
  const db = await open(":memory:");
  t.after(async () => {
    await db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const root = join(dir, "root");
  mkdirSync(root);
  symlinkSync(dir, join(root, "escape"), "junction");
  for (const path of [
    parse(dir).root,
    join(homedir(), ".ssh"),
    "../",
    "bad\0path",
  ])
    await assert.rejects(() => stage(db, path));
  const { id } = await stage(db, root);
  await assert.rejects(() => confine(db, root));
  await approve(db, id);
  assert.ok(await confine(db, root));
  for (const path of [root + "/../root", join(root, "escape"), dir])
    await assert.rejects(() => confine(db, path));
  assert.ok(
    await db.one(
      "SELECT id FROM activity WHERE operation = 'Folder access denied'",
    ),
  );
});

test("staging and approval are separate owner actions", async (t) => {
  const p = await browser(t);
  await p.goto("/settings");
  await p.getByText("Storage").click();
  await p.getByText("Choose folder").click();
  await p.getByLabel("Local root").fill(process.cwd());
  await p.getByText("Save", { exact: true }).click();
  await p.getByText("Folder staged for validation").waitFor();
  await p.getByText("Validate folder").click();
  await p.getByText("Approved", { exact: true }).waitFor();
});
