// Acceptance Test
// Traces to: L2-003, L2-071, L2-072
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { browser } from "./browser.js";
import { start } from "../server/host.js";
import { DEFAULT_TEST_DATABASE_URL, dropSchema } from "../server/db.js";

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
  const schema = `t_restart_${randomBytes(6).toString("hex")}`;
  const target = {
    connectionString: DEFAULT_TEST_DATABASE_URL,
    schema,
    persistent: true,
    storageDir: null,
  };
  t.after(() => dropSchema(DEFAULT_TEST_DATABASE_URL, schema).catch(() => {}));

  for (const method of ["POST", "GET"]) {
    const host = await start(0, target);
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

test("L2-003 AC2 task dialog matches the Today panel and fits a phone", async t => {
  const page = await browser(t);
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    await page.reload();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.getByRole("button", { name: "Add task" }).click();
      const dialog = page.getByRole("dialog", { name: "Add a task" });
      assert.equal((await dialog.boundingBox()).width, Math.min(width - 32, 475));
      const input = dialog.getByLabel("Task", { exact: true });
      assert.equal(await input.getAttribute("placeholder"), "What needs doing?");
      assert.ok(await input.evaluate(el => document.activeElement === el));
      assert.equal(await dialog.evaluate(el => getComputedStyle(el, "::backdrop").backgroundColor),
        colorScheme === "light" ? "rgba(25, 34, 28, 0.39)" : "rgba(6, 9, 6, 0.65)");
      await page.keyboard.press("Escape");
    }
  }
});
