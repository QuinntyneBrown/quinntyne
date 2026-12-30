// Acceptance Test
// Traces to: L2-040, L2-041, L2-042, L2-043, L2-044, L2-045, L2-046, L2-047,
// L2-048, L2-049, L2-050, L2-051, L2-052, L2-053, L2-054, L2-058, L2-061
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";

async function site(t, name) {
  const url = pathToFileURL("dist/" + name + "/index.html");
  assert.ok(existsSync(url), "missing " + name + " build");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  const external = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  t.after(() => assert.deepEqual(external, []));
  p.setDefaultTimeout(4000);
  await p.goto(url.href);
  return p;
}

test("personal biography, photography, project cycle, consulting and contact", async (t) => {
  const p = await site(t, "personal");
  const nav = (label) =>
    p.locator("nav").getByText(label, { exact: true }).click();
  await p.getByText("More about me").click();
  await p.getByText("See selected photographs").click();
  const photos = p.locator(".qb-stills img");
  assert.equal(await photos.count(), 3);
  await photos.first().click();
  await p.keyboard.press("ArrowLeft");
  await p.getByText("03 / 03").waitFor();
  await p.keyboard.press("Escape");
  await nav("Open source");
  assert.equal(
    await p.locator('.qb-index a[href^="https://github.com/"]').count(),
    3,
  );
  await p.locator(".qb-index button").first().click();
  const name = await p.locator("h1").innerText();
  for (let i = 0; i < 3; i++) await p.locator(".qb-band button").last().click();
  assert.equal(await p.locator("h1").innerText(), name);
  await nav("Consulting");
  await p.locator("main button").first().click();
  const subjects = await p
    .locator('a[href^="mailto:"]')
    .evaluateAll((links) =>
      links.map((l) => new URL(l.href).searchParams.get("subject")),
    );
  assert.deepEqual(subjects, [
    "Software consulting",
    "Hello, Quinntyne",
    "Photography",
  ]);
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    }),
  );
  await p.getByText("Copy", { exact: true }).click();
  await p.getByText("Selected", { exact: true }).waitFor();
  await p.getByText("Copy", { exact: true }).waitFor();
});

test("portfolio carousel, series, gallery, viewer and inquiry validation", async (t) => {
  const p = await site(t, "portfolio");
  const nav = (label) =>
    p.locator("nav").getByText(label, { exact: true }).click();
  await p.locator(".hero-photos button").last().click();
  await p
    .locator(".view-strip button:nth-child(2)[aria-current=true]")
    .waitFor();
  await p.locator(".view-body").click();
  await p.keyboard.press("Escape");
  await p.locator(".view-body:not(.zoomed)").waitFor();
  await p.keyboard.press("Escape");
  await nav("Collections");
  assert.equal(await p.locator(".project-link").count(), 3);
  await p.locator(".project-link").last().click();
  assert.equal(await p.locator(".wall button").count(), 6);
  await p.locator(".wall button").last().click();
  await p.keyboard.press("ArrowRight");
  await p
    .locator(".view-strip button:first-child[aria-current=true]")
    .waitFor();
  await p.keyboard.press("Escape");
  await nav("About");
  await p.locator("main .inline-action").click();
  await p.locator("button[type=submit]").click();
  assert.equal(await p.locator("[aria-invalid=true]").count(), 3);
  assert.equal(
    await p.evaluate(() => localStorage.length + sessionStorage.length),
    0,
  );
});

for (const name of ["personal", "portfolio"])
  test(name + " responsive screens in both themes", async (t) => {
    const p = await site(t, name);
    const screens =
      name === "personal"
        ? [
            "home",
            "about",
            "source",
            "project",
            "consulting",
            "photo",
            "contact",
          ]
        : ["home", "collections", "gallery", "lightbox", "about", "inquiry"];
    for (const screen of screens) {
      await p.goto(pathToFileURL("dist/" + name + "/" + screen + ".html").href);
      await p.locator("main").waitFor();
      for (const colorScheme of ["light", "dark"]) {
        await p.emulateMedia({ colorScheme });
        for (const width of [320, 360, 576, 768, 992, 1200, 1280]) {
          await p.setViewportSize({ width, height: 820 });
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            screen + " " + width,
          );
        }
      }
      assert.ok(
        await p.evaluate(() =>
          [...document.images].every((i) => i.alt && i.naturalWidth > 0),
        ),
        screen,
      );
    }
  });
test("contact copy timer restarts and swipe threshold is strict", async (t) => {
  const p = await site(t, "personal");
  await p.locator("nav").getByText("Contact").click();
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
    }),
  );
  await p.clock.install();
  await p.getByText("Copy", { exact: true }).click();
  await p.clock.fastForward(1900);
  await p.getByText("Copied", { exact: true }).click();
  await p.clock.fastForward(1800);
  assert.ok(await p.getByText("Copied", { exact: true }).isVisible());
  await p.clock.fastForward(800);
  assert.ok(await p.getByText("Copy", { exact: true }).isVisible());
  assert.equal(
    await p.evaluate(() => window.copied),
    await p.locator("#qb-email").innerText(),
  );
  await p.goto(pathToFileURL("dist/portfolio/lightbox.html").href);
  for (const shift of [48, 49]) {
    await p.locator(".view-body").evaluate((node, delta) => {
      const touch = (x) =>
        new Touch({ identifier: 1, target: node, clientX: x, clientY: 100 });
      node.dispatchEvent(
        new TouchEvent("touchstart", { bubbles: true, touches: [touch(150)] }),
      );
      node.dispatchEvent(
        new TouchEvent("touchend", {
          bubbles: true,
          changedTouches: [touch(150 - delta)],
        }),
      );
    }, shift);
    await p
      .locator(
        ".view-strip button:nth-child(" +
          (shift === 48 ? 1 : 2) +
          ")[aria-current=true]",
      )
      .waitFor();
  }
});
