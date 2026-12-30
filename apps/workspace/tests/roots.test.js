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

test("reject unapproved, sensitive, traversal and linked outside paths", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-roots-"));
  const db = open(":memory:");
  t.after(() => {
    db.close();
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
    assert.throws(() => stage(db, path));
  const { id } = stage(db, root);
  assert.throws(() => confine(db, root));
  approve(db, id);
  assert.ok(confine(db, root));
  for (const path of [root + "/../root", join(root, "escape"), dir])
    assert.throws(() => confine(db, path));
  assert.ok(
    db
      .prepare("SELECT id FROM activity WHERE operation='Folder access denied'")
      .get(),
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
