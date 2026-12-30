// Acceptance Test
// Traces to: L2-003, L2-071, L2-072
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { browser } from "./browser.js";
import { start } from "../server/host.js";

test("validate, retry and complete a task", async (t) => {
  const p = await browser(t);
  await p.getByRole("button", { name: "Add task" }).click();
  const save = p.locator("dialog[open] button[type=submit]");
  await save.click();
  await p.getByText("Enter a value for task.").waitFor();
  const input = p.getByLabel("Task", { exact: true });
  await input.fill("Review <proofs>");
  await p.route("**/api/tasks", (r) => r.fulfill({ status: 500 }), {
    times: 1,
  });
  await save.click();
  await p.getByText(/Could not save/).waitFor();
  assert.equal(await input.inputValue(), "Review <proofs>");
  await save.click();
  await p.getByText("Task added", { exact: true }).waitFor();
  await p.getByText("View task").click();
  await p.locator(".task:target").waitFor();
  const checkbox = p.getByRole("checkbox", { name: "Review <proofs>" });
  await Promise.all([
    p.waitForResponse((r) => r.request().method() === "PATCH"),
    checkbox.check(),
  ]);
  await p.reload();
  assert.ok(await checkbox.isChecked());
  assert.equal(await p.locator("input[type=checkbox]").count(), 1);
});

test("saved tasks survive service restart", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-os-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "test.sqlite");
  for (const method of ["POST", "GET"]) {
    const host = await start(0, file);
    try {
      const origin = "http://127.0.0.1:" + host.port;
      const response = await fetch(origin + "/api/tasks", {
        method,
        headers: { origin, "content-type": "application/json" },
        body: method === "POST" ? JSON.stringify({ title: "Pack" }) : undefined,
      });
      assert.ok(response.ok);
      if (method === "GET")
        assert.equal((await response.json())[0].title, "Pack");
    } finally {
      await host.close();
    }
  }
});
