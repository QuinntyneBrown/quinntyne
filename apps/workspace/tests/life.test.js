// Acceptance Test
// Traces to: L2-007, L2-063
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { browser } from "./browser.js";
import { start } from "../server/host.js";
import { open } from "../server/data.js";
import { DEFAULT_TEST_DATABASE_URL, dropSchema } from "../server/db.js";
import { clearSecretKey, protectionAccount } from "../server/private.js";

test("save an entry in each area, edit and recover a failed save", async (t) => {
  const p = await browser(t);
  await p.goto("/life-records");
  for (const area of [
    "Health",
    "Nutrition",
    "Shopping",
    "Finance",
    "Outings",
    "Consulting",
    "People",
  ]) {
    await p.getByRole("button", { name: area, exact: true }).click();
    await p.getByText("Add to " + area).click();
    const save = p.getByText("Save", { exact: true });
    await save.click();
    await p.getByText("Enter a value for entry.").waitFor();
    await p.getByLabel("Entry", { exact: true }).fill(area + " note");
    await save.click();
    await p.getByText(area + " note").waitFor();
    assert.equal(await p.getByText("Edit", { exact: true }).count(), 1);
  }
  await p.getByText("Edit", { exact: true }).click();
  const input = p.getByLabel("Entry", { exact: true });
  await input.fill("Edited");
  await p.route("**/api/life/**", (r) => r.fulfill({ status: 503 }), {
    times: 1,
  });
  await p.getByText("Save", { exact: true }).click();
  await p.getByText("Try again", { exact: true }).waitFor();
  assert.equal(await input.inputValue(), "Edited");
  await p.getByText("Try again", { exact: true }).click();
  await p.getByText("Edited", { exact: true }).waitFor();
});

test("owner can reopen encrypted entries stored in PostgreSQL", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-private-"));
  const schema = `t_life_${randomBytes(6).toString("hex")}`;
  const target = {
    connectionString: DEFAULT_TEST_DATABASE_URL,
    schema,
    persistent: true,
    storageDir: dir,
  };
  let keyAccount;
  t.after(async () => {
    if (keyAccount) clearSecretKey(keyAccount);
    await dropSchema(DEFAULT_TEST_DATABASE_URL, schema).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  });

  const entry = "private appointment 30842";
  for (const method of ["POST", "GET"]) {
    const host = await start(0, target);
    try {
      const origin = "http://127.0.0.1:" + host.port;
      const response = await fetch(origin + "/api/life/Health", {
        method,
        headers: { origin, "content-type": "application/json" },
        body: method === "POST" ? JSON.stringify({ entry }) : undefined,
      });
      assert.ok(response.ok);
      if (method === "GET")
        assert.equal((await response.json())[0].entry, entry);
    } finally {
      await host.close();
    }
  }

  const db = await open(target);
  try {
    keyAccount = protectionAccount(db);
    const raw = await db.one("SELECT entry FROM life LIMIT 1");
    assert.ok(!Buffer.from(raw.entry).includes(Buffer.from(entry)));
  } finally {
    await db.close();
  }
});
