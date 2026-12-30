// Acceptance Test
// Traces to: L2-002, L2-071
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("disconnect retains the current task list and unsaved edits, reconnect restores actions", async (t) => {
  const p = await browser(t);
  await p.getByText("Add task", { exact: true }).first().click();
  const input = p.getByLabel("Task", { exact: true });
  await input.fill("Remember this text");
  await p.context().setOffline(true);
  await p.getByText("Offline · Saved copy").first().waitFor();
  assert.ok(await input.isDisabled());
  await p.context().setOffline(false);
  await p.locator("dialog[open]").getByText("Reconnect").click();
  assert.equal(await input.inputValue(), "Remember this text");
  await p.locator("dialog[open] button[type=submit]").click();
  await p.getByText("Task added").waitFor();
});

test("failed loading offers local recovery", async (t) => {
  const p = await browser(t);
  await p.route("**/api/members", (r) => r.abort(), { times: 1 });
  await p.goto("/family");
  await p.getByText("Try again", { exact: true }).click();
  await p.getByText("New family member").waitFor();
});
