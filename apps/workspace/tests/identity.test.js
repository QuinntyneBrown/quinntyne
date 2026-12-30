// Acceptance Test
// Traces to: L2-055, L2-056, L2-064, L2-065, L2-066, L2-067
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { pathToFileURL } from "node:url";

test("board specimens, clear space, skip link and responsive type", async (t) => {
  const p = await browser(t);
  await p.goto(
    pathToFileURL("apps/workspace/docs/design-system/identity.html").href,
  );
  assert.equal(await p.locator("figure").count(), 6);
  for (const width of [360, 576, 768, 992, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("figure")].every(
            (f) => parseFloat(getComputedStyle(f).padding) >= 16,
          ),
      ),
    );
  }
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "MAIN");
});

test("keyboard focus stays in search and validation errors identify their input", async (t) => {
  const p = await browser(t);
  await p.keyboard.press("Control+k");
  await p.getByRole("searchbox").waitFor();
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("Shift+Tab");
  assert.ok(await p.evaluate(() => !!document.activeElement.closest("dialog")));
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Add task" }).click();
  await p.locator("dialog[open] button[type=submit]").click();
  const input = p.getByLabel("Task", { exact: true });
  assert.equal(await input.getAttribute("aria-invalid"), "true");
  assert.ok(
    await input.evaluate(
      (e) =>
        document.getElementById(e.getAttribute("aria-describedby"))
          ?.textContent,
    ),
  );
  await p.keyboard.type("tp");
  assert.equal(await input.inputValue(), "tp");
});

test("search keeps keyboard focus when its record results arrive", async (t) => {
  const p = await browser(t);
  let resume;
  const pending = new Promise((resolve) => {
    resume = resolve;
  });
  await p.route("**/api/members", async (route) => {
    await pending;
    await route.fulfill({ json: [{ id: 1, name: "Synthetic member" }] });
  });
  try {
    await p.keyboard.press("Control+k");
    const dialog = p.getByRole("dialog", { name: "Search workspace" });
    const result = dialog.locator('a[href="/today"]');
    await result.focus();
    resume();
    await dialog.getByRole("link", { name: /Synthetic member/ }).waitFor();
    assert.ok(await result.evaluate((anchor) => anchor === document.activeElement));
  } finally {
    resume();
  }
});
