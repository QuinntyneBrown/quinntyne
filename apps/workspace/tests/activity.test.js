// Acceptance Test
// Traces to: L2-021
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { open } from "../server/data.js";
import { activity, log } from "../server/audit.js";

test("activity is append only", async () => {
  const db = await open(":memory:");
  try {
    await log(db, "Test");
    await assert.rejects(
      () => db.exec("DELETE FROM activity"),
      /Append only/,
    );
    await assert.rejects(
      () => db.exec("UPDATE activity SET operation='Changed'"),
      /Append only/,
    );
    await db.exec(
      "DROP TRIGGER no_activity_update ON activity; UPDATE activity SET operation='Changed'",
    );
    await assert.rejects(() => activity(db), /integrity/);
  } finally {
    await db.close();
  }
});

test("audit successful changes without disclosing task text", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("tasks", "POST", { title: "Private note" });
    await request("tasks/1", "PATCH", { done: true });
  });
  await p.goto("/activity");
  const filter = p.getByLabel("Filter activity");
  await filter.fill("zzzz");
  await p.getByText("Clear filter").click();
  await p.getByText("PATCH tasks", { exact: true }).click();
  await p.getByRole("dialog").waitFor();
  assert.equal(await p.getByRole("dialog").locator("input").count(), 0);
  assert.ok(!(await p.locator("main").innerText()).includes("Private note"));
  await p.keyboard.press("Escape");
  await p.reload();
  await p.getByText("POST tasks", { exact: true }).waitFor();
});
