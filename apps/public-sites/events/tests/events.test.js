// Acceptance Test
// Traces to: L1-023, L2-086, L2-087, L2-088, L2-089 (Journey J63, Slice 124)
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { capturePreview } from "./capture-preview.js";
import AxeBuilder from "@axe-core/playwright";
import { pathToFileURL } from "node:url";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { build } from "esbuild";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

async function openEventsSite(t, screen = "index", options = {}) {
  const filePath = "dist/events/" + screen + ".html";
  assert.ok(existsSync(filePath), "missing events build: " + filePath);
  const url = pathToFileURL(filePath).href;
  const browser = await chromium.launch(options.launch);
  t.after(() => browser.close());
  const context = await browser.newContext(options.context);
  const page = await context.newPage();
  const external = [];
  const pageErrors = [];
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) external.push(req.url());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));
  t.after(() => {
    assert.deepEqual(external, [], "unexpected external runtime requests");
    assert.deepEqual(pageErrors, [], "unexpected uncaught page errors");
  });
  page.setDefaultTimeout(5000);
  if (options.initScript) {
    await page.addInitScript(options.initScript);
  }
  if (options.fixedTime) {
    await page.clock.install({ time: new Date(options.fixedTime) });
  }
  await page.goto(url);
  await page.locator("main").waitFor();
  return page;
}

test("L1-023 / L2-086: original branding, 12 verified Toronto events, featured showcase, local imagery", async (t) => {
  const page = await openEventsSite(t, "index");

  const bodyText = await page.locator("body").innerText();
  assert.ok(/Toronto Events/i.test(bodyText), "expected Toronto Events branding");
  assert.ok(
    !/feverup|\bfever\b/i.test(await page.content()),
    "must not contain third-party aggregator branding or URLs",
  );

  // All 12 verified real Toronto events present in the catalog
  const cards = page.locator("[data-event-card]");
  assert.equal(await cards.count(), 12);

  for (const title of [
    "DJ Skate Nights",
    "First Wednesday Night Free",
    "Classic Albums Live: Steely Dan",
    "This Land: The Group of Seven",
    "Star Wars: A New Hope in Concert",
    "KUUMBA 2027",
    "Canada's Top Ten 2027",
    "Yamato: The Drummers of Japan",
    "93rd Mainstage Revue",
    "Future Geographies",
    "Dr. Coppélius",
    "Raptors: Fierce & Feathered Dinosaurs",
  ]) {
    assert.ok(bodyText.includes(title), "missing verified event: " + title);
  }

  // Featured showcase cycles with next/prev and keyboard arrows
  const featuredTitle = page.locator("[data-featured-title]");
  const firstFeatured = await featuredTitle.innerText();
  await page.getByRole("button", { name: "Next featured event" }).click();
  const secondFeatured = await featuredTitle.innerText();
  assert.notEqual(secondFeatured, firstFeatured);
  await page.getByRole("button", { name: "Previous featured event" }).click();
  assert.equal(await featuredTitle.innerText(), firstFeatured);

  // All images load locally with descriptive alt text
  const imageCheck = await page.evaluate(() =>
    [...document.images].map((img) => ({
      alt: img.alt,
      width: img.naturalWidth,
      src: img.currentSrc || img.src,
    })),
  );
  assert.ok(imageCheck.length >= 12, "expected event artwork images");
  for (const img of imageCheck) {
    assert.ok(img.alt.trim().length > 0, "image missing alt text");
    assert.ok(img.width > 0, "image failed to load: " + img.src);
    assert.ok(!/^https?:/.test(img.src), "image must be local or data URI");
  }
});

test("L2-087: live keyword search, category pills with counts, America/Toronto date buckets, CAD price filter, empty state", async (t) => {
  // 2027-01-03T02:30:00Z is Saturday 2027-01-02 21:30 EST in America/Toronto
  // (already Sunday Jan 3 in UTC — proves explicit America/Toronto calendar date math)
  const page = await openEventsSite(t, "index", {
    fixedTime: "2027-01-03T02:30:00Z",
  });

  const tzPill = await page.locator("[data-toronto-clock]").innerText();
  assert.ok(
    tzPill.includes("America/Toronto") && tzPill.includes("Jan 2, 2027"),
    "expected America/Toronto Saturday Jan 2, 2027 display, got: " + tzPill,
  );

  // Category pill counts
  const categoryGroup = page.getByRole("group", { name: "Event categories" });
  const allPill = categoryGroup.getByRole("button", { name: /^All\b/ });
  assert.ok((await allPill.innerText()).includes("12"));

  // Date filter: Today in America/Toronto (Sat Jan 2, 2027) MUST include DJ Skate Nights
  const dateSelect = page.getByLabel("Date (America/Toronto)");
  await dateSelect.selectOption("today");
  const todayTitles = await page
    .locator("[data-event-card] h3")
    .allInnerTexts();
  assert.ok(
    todayTitles.some((name) => name.includes("DJ Skate Nights")),
    "DJ Skate Nights (Sat Jan 2 EST) must appear in Today bucket at 2027-01-03T02:30:00Z; got: " +
      todayTitles.join(", "),
  );

  // Date filter: This weekend, This week, This month, Upcoming, All dates
  for (const bucket of [
    "this-week",
    "this-weekend",
    "this-month",
    "upcoming",
    "all",
  ]) {
    await dateSelect.selectOption(bucket);
    assert.ok(
      (await page.locator("[data-event-card]").count()) >= 1,
      "expected events for date bucket " + bucket,
    );
  }

  // Price filter: Free, Under $35 CAD, $35-$75 CAD, $75+ CAD
  const priceSelect = page.getByLabel("Price (CAD)");
  await priceSelect.selectOption("free");
  assert.equal(await page.locator("[data-event-card]").count(), 3);

  await priceSelect.selectOption("under-35");
  const under35Titles = await page
    .locator("[data-event-card] h3")
    .allInnerTexts();
  assert.ok(
    under35Titles.some((name) => name.includes("Future Geographies")),
    "expected Future Geographies ($30 CAD) in Under $35 CAD",
  );
  assert.ok(
    !under35Titles.some((name) => name.includes("Star Wars")),
    "Star Wars ($57-$167 CAD) must not be in Under $35 CAD",
  );

  await priceSelect.selectOption("75-plus");
  const plus75Titles = await page
    .locator("[data-event-card] h3")
    .allInnerTexts();
  assert.ok(plus75Titles.some((name) => name.includes("Star Wars")));
  assert.ok(plus75Titles.some((name) => name.includes("Dr. Coppélius")));

  await priceSelect.selectOption("all");

  // Category filter
  await categoryGroup
    .getByRole("button", { name: /Concerts & Music/ })
    .click();
  assert.equal(await page.locator("[data-event-card]").count(), 3);

  // Live keyword search
  const searchInput = page.getByLabel("Search Toronto events");
  await searchInput.fill("Massey Hall");
  assert.equal(await page.locator("[data-event-card]").count(), 2);

  // Empty state and recovery
  await searchInput.fill("nonexistent underwater concert");
  assert.equal(await page.locator("[data-event-card]").count(), 0);
  await page.getByRole("button", { name: "Clear all filters" }).click();
  assert.equal(await page.locator("[data-event-card]").count(), 12);
});

test("L2-088: event detail view, validated https organizer booking link, zero checkout, Escape back", async (t) => {
  const page = await openEventsSite(t, "index");

  const card = page
    .locator("[data-event-card]")
    .filter({ hasText: "Star Wars: A New Hope in Concert" });
  await card.getByRole("button", { name: /View details/i }).click();

  await page
    .getByRole("heading", { level: 1, name: /Star Wars: A New Hope in Concert/ })
    .waitFor();
  const detailText = await page.locator("main").innerText();
  assert.ok(detailText.includes("Roy Thomson Hall"));
  assert.ok(detailText.includes("60 Simcoe St"));
  assert.ok(detailText.includes("$57–$167 CAD"));
  assert.ok(detailText.includes("Verified 2026-12-29"));

  // Validated external HTTPS organizer link
  const bookingLink = page.locator("a[data-booking-link]");
  const href = await bookingLink.getAttribute("href");
  const target = await bookingLink.getAttribute("target");
  const rel = await bookingLink.getAttribute("rel");
  assert.equal(
    href,
    "https://my.tso.ca/4127/4158",
  );
  assert.equal(target, "_blank");
  assert.ok(rel && rel.includes("noopener") && rel.includes("noreferrer"));

  // Zero on-site checkout forms or payment fields
  assert.equal(await page.locator("form").count(), 0);
  assert.equal(
    await page.locator('input[autocomplete*="cc-"], input[name*="card"]').count(),
    0,
  );

  // Keyboard Escape returns to Discover
  await page.keyboard.press("Escape");
  await page
    .getByRole("heading", { level: 1, name: /What's on across Toronto/i })
    .waitFor();
  assert.ok(await card.getByRole("button", { name: /View details/i }).evaluate(el => el === document.activeElement));
});

test("L2-089: saved events persistence in localStorage and resilient fallback when storage throws", async (t) => {
  // 1. Normal localStorage persistence across reload
  const page = await openEventsSite(t, "index");
  const skateCard = page
    .locator("[data-event-card]")
    .filter({ hasText: "DJ Skate Nights" });
  const saveBtn = skateCard.locator("button[data-save-toggle]");
  assert.equal(await saveBtn.getAttribute("aria-pressed"), "false");
  await saveBtn.click();
  assert.equal(await saveBtn.getAttribute("aria-pressed"), "true");

  // Reload and verify persistence
  await page.reload();
  await page.locator("main").waitFor();
  const savedNav = page.locator("header nav").getByRole("button", { name: /Saved/ });
  assert.ok((await savedNav.innerText()).includes("1"));
  await savedNav.click();
  await page.getByRole("heading", { level: 1, name: /Saved Toronto events/i }).waitFor();
  assert.equal(await page.locator("[data-event-card]").count(), 1);
  assert.ok((await page.locator("main").innerText()).includes("DJ Skate Nights"));

  // Remove saved item -> shows empty state
  await page.locator("[data-event-card] button[data-save-toggle]").click();
  assert.equal(await page.locator("[data-event-card]").count(), 0);
  await page.getByRole("button", { name: /Explore Toronto events/i }).click();
  assert.equal(await page.locator("[data-event-card]").count(), 12);

  // 2. Resilient fallback when localStorage throws SecurityError / QuotaExceededError
  const blockedPage = await openEventsSite(t, "index", {
    initScript: () => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Storage blocked", "SecurityError");
        },
      });
    },
  });
  const firstSave = blockedPage
    .locator("[data-event-card]")
    .first()
    .locator("button[data-save-toggle]");
  await firstSave.click();
  assert.equal(await firstSave.getAttribute("aria-pressed"), "true");
  await blockedPage
    .locator("header nav")
    .getByRole("button", { name: /Saved/ })
    .click();
  assert.equal(await blockedPage.locator("[data-event-card]").count(), 1);

  // 3. Resilient recovery when localStorage holds malformed JSON or invalid IDs
  const corruptPage = await openEventsSite(t, "index", {
    initScript: () => {
      window.localStorage.setItem(
        "quinntyne.toronto-events.saved.v1",
        "{not-valid-json",
      );
    },
  });
  assert.equal(await corruptPage.locator("[data-event-card]").count(), 12);
});

test("L1-023 / L2-089: responsive screens in light and dark themes, placeholder contact, and axe accessibility", async (t) => {
  const page = await openEventsSite(t, "index");
  const screens = ["home", "detail", "saved", "about"];

  for (const screen of screens) {
    await page.goto(pathToFileURL("dist/events/" + screen + ".html").href);
    await page.locator("main").waitFor();

    // Single H1 and skip link
    assert.equal(await page.locator("h1").count(), 1, "expected single h1 on " + screen);
    assert.equal(await page.locator("a.skip-link[href='#main']").count(), 1);

    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      await page.evaluate(() =>
        Promise.allSettled(document.getAnimations().map((a) => a.finished)),
      );
      for (const width of [320, 360, 576, 768, 992, 1200, 1280]) {
        await page.setViewportSize({ width, height: 820 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        assert.equal(overflow, false, `horizontal overflow on ${screen} ${colorScheme} ${width}px`);
      }

      // Axe accessibility check at desktop width in both themes
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      assert.deepEqual(
        severe.map((v) => `${v.id}: ${v.help}`),
        [],
        `accessibility violations on ${screen} (${colorScheme})`,
      );
    }
  }

  // About screen uses example.org placeholder contact
  await page.goto(pathToFileURL("dist/events/about.html").href);
  const aboutMailto = await page
    .locator('a[href^="mailto:"]')
    .first()
    .getAttribute("href");
  assert.ok(
    aboutMailto && aboutMailto.includes("@example.org"),
    "expected example.org placeholder contact, got: " + aboutMailto,
  );
});

test("L2-086 / L2-088: booking URL validator and configurable sample content contract", async () => {
  const bundle = await build({
    entryPoints: ["./apps/public-sites/events/src/index.tsx"],
    bundle: true,
    platform: "node",
    packages: "external",
    write: false,
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", bundle.outputFiles[0].text)(
    mod,
    mod.exports,
    require,
  );
  const { pages, defaultEvents, defaultConfig, isSafeExternalBookingUrl } =
    mod.exports;

  // Portfolio public-site contract
  assert.equal(typeof mod.exports.default, "function");
  assert.equal(pages.home, "home");
  assert.ok(pages.detail && pages.saved && pages.about);

  // Placeholder contact uses example.org
  assert.ok(defaultConfig.contactEmail.endsWith("@example.org"));

  // Every seed event has a validated HTTPS booking URL and verifiedDate
  assert.equal(defaultEvents.length, 12);
  for (const ev of defaultEvents) {
    assert.ok(
      isSafeExternalBookingUrl(ev.bookingUrl),
      "expected safe https URL for " + ev.id,
    );
    assert.match(ev.verifiedDate, /^\d{4}-\d{2}-\d{2}$/);
  }

  // Rejects unsafe or non-HTTPS protocols
  assert.equal(isSafeExternalBookingUrl("javascript:alert(1)"), false);
  assert.equal(isSafeExternalBookingUrl("http://example.org/tickets"), false);
  assert.equal(isSafeExternalBookingUrl("data:text/html,hi"), false);
  assert.equal(isSafeExternalBookingUrl("not-a-url"), false);
  assert.equal(isSafeExternalBookingUrl("https://user:pass@example.org"), false);
  assert.equal(isSafeExternalBookingUrl("https://ago.ca/visit"), true);
});

test("L2-089: events delivers readable HTML before hydration with strict CSP and WCAG AA", async (t) => {
  const headers = readFileSync("dist/events/_headers", "utf8");
  assert.match(headers, /connect-src 'none'/);
  assert.match(headers, /form-action 'none'/);
  assert.ok(!headers.includes("blob:"));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(pathToFileURL("dist/events/index.html").href);
  assert.ok(await noJs.locator("main#main").isVisible());
  assert.ok((await noJs.locator("main").innerText()).trim());
  assert.ok(await noJs.evaluate(() => document.querySelector('meta[name="description"]')?.content?.trim()));
  await noJs.close();

  const p = await browser.newPage();
  const violations = new Set();
  for (const screen of readdirSync("dist/events").filter((n) => n.endsWith(".html") && n !== "index.html")) {
    await p.goto(pathToFileURL("dist/events/" + screen).href);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      const res = await p.evaluate(async () =>
        (await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }))
          .violations.map((v) => v.id + " " + v.nodes[0].target + " " + v.nodes[0].failureSummary.slice(0, 120))
      );
      for (const e of res) violations.add("events " + colorScheme + " " + screen + " " + e);
    }
  }
  assert.equal([...violations].join("\n"), "");
});

test("L2-087 / L2-089 (Issue 125): search input placeholder adapts to light and dark themes matching Magic Patterns design", async (t) => {
  const page = await openEventsSite(t, "index");
  const colors = {};
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    const result = await page.evaluate(() => {
      const input = document.querySelector("#ev-search");
      const ph = getComputedStyle(input, "::placeholder");
      const probe = document.createElement("span");
      probe.style.color = getComputedStyle(input).color;
      const inner = document.createElement("span");
      inner.style.color = "color-mix(in oklab, currentcolor 50%, transparent)";
      probe.appendChild(inner);
      document.body.appendChild(probe);
      const expectedColor = getComputedStyle(inner).color;
      probe.remove();
      return {
        color: ph.color,
        opacity: ph.opacity,
        expectedColor,
      };
    });
    assert.equal(result.opacity, "1", `expected placeholder opacity 1 in ${colorScheme}`);
    assert.equal(
      result.color,
      result.expectedColor,
      `expected #ev-search::placeholder color to match design (${result.expectedColor}) in ${colorScheme}, got ${result.color}`,
    );
    colors[colorScheme] = result.color;
  }
  assert.notEqual(
    colors.light,
    colors.dark,
    "placeholder color must adapt between light and dark themes",
  );
});

test("L2-089 (Issue 126): events HTML mocks pass phone/desktop layout, WCAG AA contrast, and placeholder parity", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const mockPages = ["default", "filtered", "empty", "detail", "saved", "about"];
  const violations = [];

  for (const name of mockPages) {
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      for (const width of [360, 1280]) {
        await page.setViewportSize({ width, height: 820 });
        await page.goto(
          pathToFileURL(`apps/public-sites/events/docs/mocks/${name}.html`).href +
            `?chrome=0&theme=${colorScheme}`,
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        assert.equal(overflow, false, `horizontal overflow on mock ${name} ${colorScheme} ${width}px`);

        await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
        const res = await page.evaluate(async () =>
          (await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }))
            .violations.map((v) => `${v.id}: ${v.nodes[0].target}`),
        );
        for (const item of res) {
          violations.push(`${name} ${colorScheme} ${width}px -> ${item}`);
        }
      }
    }
  }
  assert.deepEqual(violations, [], "HTML mock WCAG AA violations");

  // Verify default.html search placeholder matches design-system/Magic Patterns parity
  await page.setViewportSize({ width: 1280, height: 820 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    await page.goto(
      pathToFileURL("apps/public-sites/events/docs/mocks/default.html").href +
        `?chrome=0&theme=${colorScheme}`,
    );
    const check = await page.evaluate(() => {
      const input = document.querySelector("#mock-search");
      const ph = getComputedStyle(input, "::placeholder");
      const probe = document.createElement("span");
      probe.style.color = getComputedStyle(input).color;
      const inner = document.createElement("span");
      inner.style.color = "color-mix(in oklab, currentcolor 50%, transparent)";
      probe.appendChild(inner);
      document.body.appendChild(probe);
      const expected = getComputedStyle(inner).color;
      probe.remove();
      return { color: ph.color, opacity: ph.opacity, expected };
    });
    assert.equal(check.opacity, "1");
    assert.equal(check.color, check.expected, `mock placeholder mismatch in ${colorScheme}`);
  }
});

for (const colorScheme of ["light", "dark"]) {
  test("L2-089: repeatable drawer captures in " + colorScheme, async (t) => {
    const sharp = require("sharp");
    const viewport = { width: 390, height: 844 };
    // Start at the target layout and theme so the first paint uses the capture settings.
    const page = await openEventsSite(t, "index", {
      context: { viewport, colorScheme },
      // Partial tile repaints can change the antialiasing of the sticky SVG.
      launch: { args: ["--disable-partial-raster"] },
    });
    await page.locator(".ev-menu-toggle").click();
    await page.locator(".ev-drawer").waitFor();
    const capture = fullPage => capturePreview(page, { fullPage });
    const first = await capture(true);
    assert.ok(first.equals(await capture(true)), "full-page drawer changed");
    const visible = await sharp(first).extract({ left: 0, top: 0, ...viewport }).raw().toBuffer();
    assert.ok(visible.equals(await sharp(await capture(false)).raw().toBuffer()), "viewport differs");
    assert.ok(visible.equals(await sharp(await capture(false)).raw().toBuffer()), "second viewport differs");
  });
}

test("L2-089: drawer archive distinguishes reference conflicts from app changes", async () => {
  const { drawerDifferences } = await import("./drawer-references.js");
  const sharp = require("sharp");
  const image = height => sharp({ create: { width: 390, height, channels: 4, background: "white" } });
  const full = await image(900).png().toBuffer();
  const viewport = await image(844).png().toBuffer();
  assert.equal(await drawerDifferences(full, viewport), 0);
  const changed = await image(844).composite([{
    input: { create: { width: 1, height: 1, channels: 4, background: "black" } },
    left: 389, top: 843,
  }]).png().toBuffer();
  assert.equal(await drawerDifferences(full, changed), 1);
  await assert.rejects(drawerDifferences(viewport, full), /dimensions/);
});

if (process.env.EVENTS_AUDIT_DIR) {
  test("L2-089: frozen drawer archive agrees across viewport and full page", async () => {
    const { checkDrawerArchive } = await import("./drawer-references.js");
    await checkDrawerArchive(process.env.EVENTS_AUDIT_DIR);
  });
}

test("L2-089: drawer capture rejects undecodable images before comparing pixels", async t => {
  const page = await openEventsSite(t);
  await page.evaluate(() => {
    const image = new Image();
    image.src = "data:image/png;base64,AAAA";
    document.body.append(image);
  });
  await assert.rejects(capturePreview(page, { fullPage: true }), /decode/i);
});
