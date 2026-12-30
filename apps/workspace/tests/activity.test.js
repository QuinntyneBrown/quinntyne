// Acceptance Test
// Traces to: L2-021
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { open } from "../server/data.js";
import { activity, log } from "../server/audit.js";

test("activity is append only", () => {
  const db = open(":memory:");
  try {
    log(db, "Test");
    assert.throws(() => db.exec("DELETE FROM activity"), /Append only/);
    assert.throws(
      () => db.exec("UPDATE activity SET operation='Changed'"),
      /Append only/,
    );
    db.exec(
      "DROP TRIGGER no_activity_update; UPDATE activity SET operation='Changed'",
    );
    assert.throws(() => activity(db), /integrity/);
  } finally {
    db.close();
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
