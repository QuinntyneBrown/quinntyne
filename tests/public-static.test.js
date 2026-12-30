// Acceptance Test
// Traces to: L2-077, L2-081, L2-085, L2-089
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

test("new public sites deliver readable HTML before hydration", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ javaScriptEnabled: false });
  const external = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) external.push(request.url());
  });
  const descriptions = new Set();
  for (const site of ["coaching", "marketplace", "spin", "events"]) {
    const dir = "dist/" + site + "/";
    const headers = readFileSync(dir + "_headers", "utf8");
    assert.match(headers, /connect-src 'none'/);
    assert.match(headers, /form-action 'none'/);
    assert.equal(headers.includes("blob:"), site === "spin");
    await page.goto(pathToFileURL(dir + "index.html").href);
    const description = await page.evaluate(
      () => document.querySelector('meta[name="description"]')?.content,
    );
    assert.ok(description?.trim(), site);
    descriptions.add(description);
    assert.ok(await page.locator("main#main").isVisible(), site);
    assert.ok((await page.locator("main").innerText()).trim(), site);
  }
  assert.equal(descriptions.size, 4);
  assert.deepEqual(external, []);
});
