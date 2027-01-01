// Acceptance Test
// Traces to: L2-001, L2-064, L2-065
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { browser } from "./browser.js";

test("desktop navigation uses the approved rail width across workspace pages", async (t) => {
  const p = await browser(t);
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme });
    for (const route of ["calendar", "family"]) {
      await p.goto("/" + route);
      const rail = p.locator("aside");
      await p.setViewportSize({ width: 991, height: 900 });
      assert.equal(await rail.isVisible(), false);
      for (const width of [992, 1280]) {
        await p.setViewportSize({ width, height: 900 });
        assert.equal((await rail.boundingBox())?.width, 220, route + " " + colorScheme + " " + width);
        const mark = rail.locator(".sidebar__brand svg[aria-hidden=true]");
        const wordmark = rail.getByRole("img", { name: "Quinntyne", exact: true });
        const [symbol, word] = await Promise.all([mark.boundingBox(), wordmark.boundingBox()]);
        assert.deepEqual(symbol, { x: 26, y: 27, width: 31, height: 31 });
        assert.deepEqual(word, { x: 62.8125, y: 27, width: 108.5, height: 31 });
        assert.equal(await wordmark.evaluate((svg) => getComputedStyle(svg).color),
          colorScheme === "light" ? "rgb(29, 33, 30)" : "rgb(243, 243, 235)");
      }
    }
  }
  await p.goto("/today");
  const shortcuts = p.getByRole("navigation", { name: "Workspace shortcuts" });
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme });
    for (const width of [992, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      const home = await shortcuts.locator(".today-brand").boundingBox();
      const personal = await shortcuts.getByRole("link", { name: "Personal", exact: true }).boundingBox();
      const repos = await shortcuts.getByRole("link", { name: "Repositories", exact: true }).boundingBox();
      assert.equal(home.y + home.height, 88);
      assert.equal(personal.y, home.y + home.height);
      assert.equal(repos.y - personal.y, 41);
    }
  }
  const brand = p.getByRole("link", { name: "Quinntyne", exact: true });
  assert.ok(await brand.getByRole("img", { name: "Quinntyne", exact: true }).isVisible());
});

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
