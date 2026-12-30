// Acceptance Test
// Traces to: L2-001, L2-064, L2-065
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { browser } from "./browser.js";

test("navigate all workspace destinations and switch themes", async (t) => {
  const p = await browser(t);
  const routes = readdirSync("apps/workspace/docs/mocks/pages");
  const sidebar = p.locator("nav.sidebar");
  assert.equal(await sidebar.locator("a").count(), 39);
  for (const route of routes) {
    if (await p.locator(".today-destinations:not([open]) summary").isVisible())
      await p.locator(".today-destinations summary").click();
    await sidebar.locator('a[href="/' + route + '"]').click();
    await p.waitForURL("**/" + route);
    assert.ok(await p.locator("main h1").innerText());
    for (const width of [320, 360, 576, 768, 992, 1200, 1280]) {
      await p.setViewportSize({ width, height: 780 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + " " + width,
      );
    }
  }
  await p.setViewportSize({ width: 375, height: 740 });
  await p.getByText("Open menu").click();
  await p.getByText("Close menu").click();
  await p.getByText("Open menu").click();
  await sidebar.locator('a[href="/today"]').click();
  await p.waitForURL("**/today");
  await p.keyboard.press("t");
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.reload();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "MAIN");
});
