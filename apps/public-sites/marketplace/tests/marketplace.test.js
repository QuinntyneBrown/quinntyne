// Acceptance Test — Slice 122: Local Marketplace (public-sites/marketplace)
// Traces to: L1-021, L2-078, L2-079, L2-080, L2-081 (Journey J61)
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { capturePreview } from "./capture-preview.js";
import { pathToFileURL } from "node:url";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import {
  validateCatalog,
  filterAndSortItems,
  formatCad,
  buildSellerInquiry,
  PAYMENT_METHODS,
} from "../src/marketplace.js";

function loadCatalogJson() {
  const raw = readFileSync("apps/public-sites/marketplace/src/catalog.json", "utf8");
  return JSON.parse(raw);
}

async function openMarketplace(t, screen = "index") {
  const file = "dist/marketplace/" + screen + ".html";
  assert.ok(existsSync(file), "missing marketplace build: " + file);
  const url = pathToFileURL(file);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  const external = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  t.after(() => assert.deepEqual(external, []));
  p.setDefaultTimeout(5000);
  await p.goto(url.href);
  return p;
}

test("L2-078: standalone editable catalog validates schema and rejects malformed items", () => {
  const data = loadCatalogJson();
  const result = validateCatalog(data);
  assert.equal(result.errors.length, 0, result.errors.join("; "));
  assert.ok(result.items.length >= 6, "expected at least 6 sample items");
  assert.match(result.seller.contactEmail, /@example\.org$/);

  const conditions = new Set(result.items.map((i) => i.condition));
  for (const c of ["New", "Like New", "Good", "Fair"])
    assert.ok(conditions.has(c), "catalog should include condition: " + c);

  const statuses = new Set(result.items.map((i) => i.status));
  assert.ok(statuses.has("available"), "catalog should include available items");
  assert.ok(statuses.has("sold"), "catalog should include sold items");

  assert.ok(result.items.some((i) => i.priceCad < 50), "missing Under $50 CAD item");
  assert.ok(
    result.items.some((i) => i.priceCad >= 50 && i.priceCad <= 200),
    "missing $50-$200 CAD item",
  );
  assert.ok(result.items.some((i) => i.priceCad > 200), "missing $200+ CAD item");

  // Validate negative / malformed items are rejected by pure helper
  const baseItem = result.items[0];
  const badCases = [
    { ...baseItem, id: "" },
    { ...baseItem, title: "   " },
    { ...baseItem, priceCad: -1 },
    { ...baseItem, priceCad: Number.NaN },
    { ...baseItem, priceCad: Number.POSITIVE_INFINITY },
    { ...baseItem, condition: "Mint" },
    { ...baseItem, status: "reserved" },
    { ...baseItem, listedDate: "2026-02-30" },
    { ...baseItem, listedDate: "12/29/2026" },
    { ...baseItem, specs: [] },
    { ...baseItem, images: [{ ref: "https://evil.example/img.jpg", alt: "Remote" }] },
    { ...baseItem, images: [{ ref: "local://camera-front", alt: "" }] },
  ];
  for (const bad of badCases) {
    const check = validateCatalog({ seller: data.seller, items: [bad] });
    assert.ok(
      check.errors.length > 0 && check.items.length === 0,
      "expected validation failure for " + JSON.stringify(bad),
    );
  }

  // Duplicate IDs rejected
  const dupCheck = validateCatalog({
    seller: data.seller,
    items: [baseItem, { ...baseItem }],
  });
  assert.ok(dupCheck.errors.some((e) => /duplicate/i.test(e)));
});

test("L2-079: discovery helper filters by keyword, condition, category, CAD tier, availability and sort", () => {
  const { items } = validateCatalog(loadCatalogJson());
  const availableOnly = filterAndSortItems(items, { includeSold: false });
  assert.ok(availableOnly.every((i) => i.status === "available"));

  const withSold = filterAndSortItems(items, { includeSold: true });
  assert.equal(withSold.length, items.length);
  assert.ok(withSold.some((i) => i.status === "sold"));

  const newOnly = filterAndSortItems(items, { condition: "New", includeSold: true });
  assert.ok(newOnly.length > 0 && newOnly.every((i) => i.condition === "New"));

  const usedOnly = filterAndSortItems(items, { condition: "Used", includeSold: true });
  assert.ok(
    usedOnly.length > 0 &&
      usedOnly.every((i) => ["Like New", "Good", "Fair"].includes(i.condition)),
  );

  const under50 = filterAndSortItems(items, { priceTier: "under-50", includeSold: true });
  assert.ok(under50.length > 0 && under50.every((i) => i.priceCad < 50));

  const midTier = filterAndSortItems(items, { priceTier: "50-200", includeSold: true });
  assert.ok(midTier.length > 0 && midTier.every((i) => i.priceCad >= 50 && i.priceCad <= 200));

  const highTier = filterAndSortItems(items, { priceTier: "200-plus", includeSold: true });
  assert.ok(highTier.length > 0 && highTier.every((i) => i.priceCad > 200));

  const lowToHigh = filterAndSortItems(items, { sort: "price-asc", includeSold: true });
  for (let i = 1; i < lowToHigh.length; i++)
    assert.ok(lowToHigh[i].priceCad >= lowToHigh[i - 1].priceCad);

  const highToLow = filterAndSortItems(items, { sort: "price-desc", includeSold: true });
  for (let i = 1; i < highToLow.length; i++)
    assert.ok(highToLow[i].priceCad <= highToLow[i - 1].priceCad);

  const noMatches = filterAndSortItems(items, { query: "zzzz-no-such-listing-999" });
  assert.equal(noMatches.length, 0);

  assert.equal(formatCad(0), "$0 CAD");
  assert.equal(formatCad(185), "$185 CAD");
  assert.equal(formatCad(1450), "$1,450 CAD");
});

test("L2-081: defense-in-depth sold guard and strict item-bound mailto inquiry encoding", () => {
  const { items, seller } = validateCatalog(loadCatalogJson());
  const availableItem = items.find((i) => i.status === "available");
  const soldItem = items.find((i) => i.status === "sold");
  assert.ok(availableItem && soldItem);

  const validForm = {
    itemId: availableItem.id,
    buyerName: "A".repeat(70),
    buyerEmail: "buyer@example.org",
    paymentMethod: PAYMENT_METHODS[1],
    pickupWindow: "Saturday 10:00-13:00 near " + availableItem.pickupArea,
    message: "?&cc=evil@example.org&bcc=x\n<script>alert(1)</script>".padEnd(380, "x"),
  };

  // Defense-in-depth: sold item and unknown itemId MUST be rejected even with valid fields
  const soldResult = buildSellerInquiry(
    { ...validForm, itemId: soldItem.id },
    items,
    seller.contactEmail,
  );
  assert.equal(soldResult.href, undefined);
  assert.ok(soldResult.errors.itemId, "sold item must produce itemId error");

  const unknownResult = buildSellerInquiry(
    { ...validForm, itemId: "non-existent-item-id" },
    items,
    seller.contactEmail,
  );
  assert.equal(unknownResult.href, undefined);
  assert.ok(unknownResult.errors.itemId, "unknown item must produce itemId error");

  // Field boundary rejections
  const invalidCases = [
    { buyerName: "   " },
    { buyerName: "N".repeat(71) },
    { buyerEmail: "" },
    { buyerEmail: "not-an-email" },
    { buyerEmail: "a@example.org\r\n" },
    { buyerEmail: "a".repeat(110) + "@example.org" },
    { paymentMethod: "Credit Card" },
    { paymentMethod: "Stripe" },
    { pickupWindow: "   " },
    { pickupWindow: "Sat\nSun" },
    { pickupWindow: "W".repeat(121) },
    { message: "   " },
    { message: "M".repeat(381) },
  ];
  for (const patch of invalidCases) {
    const res = buildSellerInquiry({ ...validForm, ...patch }, items, seller.contactEmail);
    assert.equal(res.href, undefined, "expected failure for " + JSON.stringify(patch));
    assert.ok(Object.keys(res.errors).length > 0);
  }

  // Valid boundary check + strict percent encoding
  const ok = buildSellerInquiry(validForm, items, seller.contactEmail);
  assert.deepEqual(ok.errors, {});
  assert.ok(ok.href && ok.href.startsWith("mailto:" + seller.contactEmail + "?"));
  const url = new URL(ok.href);
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.ok(url.searchParams.get("subject").includes(availableItem.title));
  const body = url.searchParams.get("body");
  assert.ok(body.includes(availableItem.title));
  assert.ok(body.includes(formatCad(availableItem.priceCad)));
  assert.ok(body.includes(validForm.paymentMethod));
  assert.ok(body.includes(validForm.pickupWindow));
  assert.ok(body.includes(validForm.message));
  assert.ok(body.includes(validForm.buyerName));
  assert.ok(body.includes(validForm.buyerEmail));
});

test("L2-081: catalog hero uses the approved regular serif", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  const heading = page.getByRole("heading", { name: "Personal gear & studio items" });
  const typography = await heading.evaluate((element) => {
    const { fontFamily, fontSize, fontWeight } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight };
  });
  assert.deepEqual(typography, {
    fontFamily: '"Times New Roman", serif',
    fontSize: "48px",
    fontWeight: "400",
  });
});

test("L2-081: catalog filters use the approved control text size", async (t) => {
  const page = await openMarketplace(t);
  const controls = page.locator(".mp-filter-panel :is(.mp-input, .mp-select)");
  assert.equal(await controls.count(), 4);
  assert.deepEqual(
    await controls.evaluateAll((fields) => fields.map((field) => getComputedStyle(field).fontSize)),
    ["16px", "16px", "16px", "16px"],
  );
});

test("L2-081: tablet catalog keeps the availability toggle on the filter row", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.evaluate(() => document.fonts.ready);

  const [sort, toggle] = await Promise.all([
    page.getByLabel("Sort by").boundingBox(),
    page.locator(".mp-toggle").boundingBox(),
  ]);
  assert.ok(sort && toggle);
  assert.equal(toggle.y, sort.y);
  assert.ok(toggle.height >= 44);
});

test("L2-081: mobile catalog wraps the third highlight stat card to match the approved layout", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);

  const stats = page.locator(".mp-hero__stats .mp-stat");
  assert.equal(await stats.count(), 3);
  const [first, second, third] = await Promise.all([
    stats.nth(0).boundingBox(),
    stats.nth(1).boundingBox(),
    stats.nth(2).boundingBox(),
  ]);
  assert.ok(first && second && third);
  assert.equal(first.y, second.y);
  assert.ok(third.y > first.y + first.height, "expected third stat card on second row at 390px");
  assert.equal(third.x, first.x);

  await page.setViewportSize({ width: 768, height: 1024 });
  const tabletBoxes = await Promise.all([
    stats.nth(0).boundingBox(),
    stats.nth(1).boundingBox(),
    stats.nth(2).boundingBox(),
  ]);
  assert.equal(tabletBoxes[0].y, tabletBoxes[2].y, "expected all three stat cards in one row at 768px");
});

test("L2-079, L2-081: detail, inquiry and no-results use the approved regular serif", async (t) => {
  const page = await openMarketplace(t);
  const font = (locator) => locator.evaluate((element) => getComputedStyle(element).fontFamily);
  const displayFont = '"Times New Roman", serif';

  const search = page.getByRole("searchbox", { name: "Search items" });
  await search.fill("no-synthetic-match-z19");
  const noResults = page.getByRole("heading", { name: "No matching items", exact: true });
  assert.equal(await font(noResults), displayFont);
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();

  await page.locator(".mp-card__trigger").first().click();
  const detailTitle = page.getByRole("heading", { level: 1, name: "Fujifilm X100V Silver Rangefinder" });
  assert.equal(await font(detailTitle), displayFont);

  await page.getByRole("button", { name: "Contact seller", exact: true }).click();
  const inquiryTitle = page.getByRole("heading", { level: 1, name: "Contact seller", exact: true });
  assert.equal(await font(inquiryTitle), displayFont);
});

test("L2-080, L2-081: empty-state and closed-inquiry headings use the approved regular serif", async (t) => {
  const page = await openMarketplace(t, "detail");
  const families = await page.evaluate(() => {
    const main = document.querySelector("main");
    const emptySec = document.createElement("section");
    emptySec.className = "mp-empty-state";
    const emptyH1 = document.createElement("h1");
    emptyH1.textContent = "Item not found";
    emptySec.appendChild(emptyH1);

    const guardWrap = document.createElement("div");
    guardWrap.className = "mp-container mp-stack-lg";
    const guardH1 = document.createElement("h1");
    guardH1.textContent = "Inquiries closed for this item";
    guardWrap.appendChild(guardH1);

    main.append(emptySec, guardWrap);
    const result = {
      emptyH1: getComputedStyle(emptyH1).fontFamily,
      guardH1: getComputedStyle(guardH1).fontFamily,
      specsH2: getComputedStyle(document.querySelector(".mp-specs h2")).fontFamily,
    };
    emptySec.remove();
    guardWrap.remove();
    return result;
  });

  assert.equal(families.emptyH1, '"Times New Roman", serif');
  assert.equal(families.guardH1, '"Times New Roman", serif');
  assert.match(families.specsH2, /DM Sans/);
});

test("L2-081: desktop inquiry sidebar wraps the bound item title to match the approved layout", async (t) => {
  const page = await openMarketplace(t, "inquiry");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => document.fonts.ready);

  const box = await page.locator(".mp-bound-item h2").boundingBox();
  assert.ok(box);
  assert.ok(
    box.height >= 40,
    `expected two-line wrapped bound item title at 1280px, got height=${box.height}`,
  );
});

test("L2-081: tablet and mobile catalog card title measure matches approved full-page height", async (t) => {
  const page = await openMarketplace(t);
  for (const [width, height, expectedHeight] of [
    [768, 1024, 2296],
    [390, 844, 4278],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    const heights = await page
      .locator(".mp-card__title")
      .evaluateAll((nodes) => nodes.map((el) => Math.round(el.getBoundingClientRect().height)));
    assert.equal(heights.length, 6);
    for (let i = 0; i < 5; i++) {
      assert.ok(heights[i] < 60, `card ${i + 1} should stay two lines at ${width}px, got ${heights[i]}`);
    }
    assert.ok(heights[5] >= 64, `card 6 should wrap to three lines at ${width}px, got ${heights[5]}`);
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.equal(scrollHeight, expectedHeight);
  }
});

test("L2-080, L2-081: mobile detail payment heading wraps cleanly to match the approved layout", async (t) => {
  const page = await openMarketplace(t, "detail");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  const mobileBox = await page.locator(".mp-payment-box__head h2").boundingBox();
  assert.ok(mobileBox);
  assert.ok(
    mobileBox.height >= 40,
    `expected two-line payment heading at 390px, got height=${mobileBox.height}`,
  );

  await page.setViewportSize({ width: 768, height: 1024 });
  const tabletBox = await page.locator(".mp-payment-box__head h2").boundingBox();
  assert.ok(tabletBox && tabletBox.height < 35, "expected single-line payment heading at 768px");
});

test("L2-078..L2-081: end-to-end discovery, detail, sold guard, no-checkout, and inquiry flow", async (t) => {
  const p = await openMarketplace(t, "index");

  // Strictly no checkout or shopping cart UI
  const bodyText = await p.locator("body").innerText();
  assert.ok(!/\badd to cart\b|\bcheckout now\b|\bcredit card\b/i.test(bodyText));

  // Default state shows only available items (zero Sold badges visible)
  const initialCount = await p.locator("[data-listing-card]").count();
  assert.ok(initialCount >= 4);
  assert.equal(await p.locator('[data-listing-card][data-status="sold"]').count(), 0);

  // Keyword search + recoverable No matching items + Clear filters
  const search = p.getByLabel("Search items");
  await search.fill("xyznonexistentitem999");
  await p.getByText("No matching items").waitFor();
  await p.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await p.locator("[data-listing-card]").count(), initialCount);

  // Condition filter (New vs Used vs All)
  await p.getByRole("button", { name: "New", exact: true }).click();
  const newCards = await p.locator("[data-listing-card]").count();
  assert.ok(newCards >= 1 && newCards < initialCount);
  await p.getByRole("button", { name: "Used", exact: true }).click();
  const usedCards = await p.locator("[data-listing-card]").count();
  assert.ok(usedCards >= 1);
  await p.getByRole("button", { name: "All", exact: true }).click();

  // Price tier filter & sort order
  await p.getByLabel("CAD price tier").selectOption("under-50");
  assert.ok((await p.locator("[data-listing-card]").count()) >= 1);
  await p.getByLabel("CAD price tier").selectOption("All");
  await p.getByLabel("Sort by").selectOption("price-asc");
  const pricesAsc = await p
    .locator("[data-listing-card]")
    .evaluateAll((nodes) => nodes.map((n) => Number(n.dataset.priceCad)));
  for (let i = 1; i < pricesAsc.length; i++)
    assert.ok(pricesAsc[i] >= pricesAsc[i - 1]);

  // Include sold toggle reveals sold listings with prominent Sold badge
  await p.getByLabel("Include sold").check();
  const soldCards = p.locator('[data-listing-card][data-status="sold"]');
  assert.ok((await soldCards.count()) >= 1);
  await soldCards.first().getByRole("button").first().click();

  // Sold detail screen: prominent Sold badge + Contact seller disabled/blocked
  await p.locator('[data-sold-banner]').waitFor();
  const blockedBtn = p.locator("[data-contact-seller]");
  assert.ok(await blockedBtn.isDisabled(), "Contact seller must be disabled for sold items");

  // Return to catalog and open an available item
  await p.getByRole("button", { name: /Back to catalog/i }).click();
  const availCard = p.locator('[data-listing-card][data-status="available"]').first();
  await availCard.getByRole("button").first().click();

  // Detail view: specs, pickup area, Cash (CAD) & Interac e-Transfer (CAD) notes, keyboard gallery
  await p.getByText("Cash (CAD)", { exact: true }).waitFor();
  await p.getByText("Interac e-Transfer (CAD)", { exact: true }).waitFor();
  assert.ok((await p.locator("[data-specs-list] li").count()) >= 2);
  const thumbs = p.locator("[data-gallery-thumb]");
  if ((await thumbs.count()) > 1) {
    await p.locator("[data-gallery-stage]").focus();
    await p.keyboard.press("ArrowRight");
    await thumbs.nth(1).getAttribute("aria-current").then((v) => assert.equal(v, "true"));
    await p.keyboard.press("ArrowLeft");
    await thumbs.nth(0).getAttribute("aria-current").then((v) => assert.equal(v, "true"));
  }

  // Open item-bound Contact seller form
  await p.locator("[data-contact-seller]").click();

  // Validation errors on empty submit
  await p.locator('button[type="submit"]').click();
  assert.ok((await p.locator('[aria-invalid="true"]').count()) >= 4);

  // Fill valid inquiry and verify draft generation (intercepting mailto navigation)
  await p.getByLabel("Your name").fill("Jordan Lee");
  await p.getByLabel("Email address").fill("jordan@example.org");
  await p.getByLabel(/Interac e-Transfer \(CAD\)/i).check();
  await p.getByLabel("Preferred pickup window").fill("Sunday 14:00 near subway");
  await p.getByLabel("Message to seller").fill("Is this still available for pickup this weekend?");
  await p.locator('button[type="submit"]').click();

  const mailtoHref = await p.locator('[data-draft-mailto]').getAttribute("href");
  assert.ok(mailtoHref && mailtoHref.startsWith("mailto:marketplace@example.org?"));
  const parsed = new URL(mailtoHref);
  assert.deepEqual([...parsed.searchParams.keys()], ["subject", "body"]);
  assert.ok(parsed.searchParams.get("body").includes("Interac e-Transfer (CAD)"));
  assert.ok(parsed.searchParams.get("body").includes("Sunday 14:00 near subway"));

  // Clipboard copy + timer reset + fallback when clipboard unavailable
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.__copied = text) },
      configurable: true,
    }),
  );
  await p.clock.install();
  const copyBtn = p.locator("[data-copy-email]");
  await copyBtn.click();
  await p.getByText("Copied", { exact: true }).waitFor();
  assert.equal(await p.evaluate(() => window.__copied), "marketplace@example.org");
  await p.clock.fastForward(1900);
  await copyBtn.click();
  await p.clock.fastForward(1800);
  assert.ok(await p.getByText("Copied", { exact: true }).isVisible());
  await p.clock.fastForward(800);
  assert.ok(await p.getByText("Copy", { exact: true }).isVisible());

  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    }),
  );
  await copyBtn.click();
  await p.getByText("Selected", { exact: true }).waitFor();

  // Zero browser storage / cookies
  assert.equal(
    await p.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length),
    0,
  );
});

test("L2-081: responsive viewports (320..1280) and WCAG 2.0/2.1 AA in light and dark themes", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  const external = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  t.after(() => assert.deepEqual(external, []));

  const screens = readdirSync("dist/marketplace").filter(
    (n) => n.endsWith(".html") && n !== "index.html",
  );
  assert.ok(screens.includes("home.html") && screens.includes("detail.html") && screens.includes("inquiry.html") && screens.includes("sold.html"));

  const violations = new Set();
  for (const screen of screens) {
    await p.goto(pathToFileURL("dist/marketplace/" + screen).href);
    await p.locator("main").waitFor();
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });

    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      for (const width of [320, 360, 576, 768, 992, 1200, 1280]) {
        await p.setViewportSize({ width, height: 820 });
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `Horizontal overflow on ${screen} (${colorScheme}) at ${width}px`,
        );
      }
      await p.setViewportSize({ width: 1280, height: 820 });
      const result = await p.evaluate(async () =>
        (
          await axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
            },
          })
        ).violations.map(
          (v) =>
            v.id +
            " " +
            v.nodes[0].target +
            " " +
            v.nodes[0].failureSummary.slice(0, 140),
        ),
      );
      for (const error of result)
        violations.add(colorScheme + " " + screen + " " + error);
    }

    assert.ok(
      await p.evaluate(() =>
        [...document.images].every((i) => i.alt && i.naturalWidth > 0),
      ),
      "Missing alt or broken image on " + screen,
    );
  }
  assert.equal([...violations].join("\n"), "");
});

test("L2-081: HTML mocks pass responsive phone/desktop checks in light and dark themes", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  const mockPaths = [
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-catalog/default.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-catalog/include-sold.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-catalog/no-results.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-item/default.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-item/sold.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-inquiry/default.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-inquiry/invalid.html",
    "apps/public-sites/marketplace/docs/mocks/pages/marketplace-inquiry/sold-blocked.html",
  ];
  for (const mock of mockPaths) {
    assert.ok(existsSync(mock), "missing mock: " + mock);
    for (const theme of ["light", "dark"]) {
      await p.goto(pathToFileURL(mock).href + "?theme=" + theme + "&chrome=0");
      for (const width of [360, 1280]) {
        await p.setViewportSize({ width, height: 800 });
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `Mock overflow on ${mock} (${theme}) at ${width}px`,
        );
      }
    }
  }
});

test("L2-081: marketplace delivers readable HTML before hydration with strict CSP headers", async (t) => {
  const headers = readFileSync("dist/marketplace/_headers", "utf8");
  assert.match(headers, /connect-src 'none'/);
  assert.match(headers, /form-action 'none'/);
  assert.ok(!headers.includes("blob:"));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(pathToFileURL("dist/marketplace/index.html").href);
  assert.ok(await page.locator("main#main").isVisible());
  assert.ok((await page.locator("main").innerText()).trim());
  assert.ok(await page.evaluate(() => document.querySelector('meta[name="description"]')?.content?.trim()));
});

test("L2-081: Back restores inquiry and catalog focus", async (t) => {
  const page = await openMarketplace(t);
  const card = page.locator('.mp-card__trigger').first();
  const contact = page.locator('[data-contact-seller]');
  const back = page.locator('.mp-back-link');
  await card.press("Enter");
  await contact.press("Enter");
  await back.press("Enter");
  assert.ok(await contact.evaluate(el => el === document.activeElement));
  await back.press("Enter");
  assert.ok(await card.evaluate(el => el === document.activeElement));
});

test("L2-081: dark mobile catalog and desktop inquiry preserve reference wrapping", async (t) => {
  const page = await openMarketplace(t);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 4189);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator(".mp-card__trigger").first().click();
  await page.locator("[data-contact-seller]").click();
  assert.ok((await page.locator(".mp-bound-item h2").boundingBox()).height < 30);
});

test("L2-081: prepared desktop draft releases the default item title width", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator(".mp-card__trigger").first().click();
  await page.locator("[data-contact-seller]").click();
  await page.getByLabel("Your name").fill("Jordan Lee");
  await page.getByLabel("Email address").fill("jordan@example.org");
  await page.getByLabel(/Interac e-Transfer/i).check();
  await page.getByLabel("Preferred pickup window").fill("Sunday 14:00 near Trinity Bellwoods");
  await page.getByLabel("Message to seller").fill("Is this still available for local pickup this weekend?");
  await page.locator('button[type="submit"]').click();
  await page.locator(".mp-draft-preview").waitFor();
  const draft = await page.locator(".mp-draft-code").innerText();
  assert.ok(draft.includes("Preferred in-person payment: Interac e-Transfer (CAD)"));
  assert.ok(draft.includes("Sunday 14:00 near Trinity Bellwoods"));
  assert.ok(draft.includes("Is this still available for local pickup this weekend?"));
  assert.ok((await page.locator(".mp-bound-item h2").boundingBox()).height < 30);
});

test("L2-081: desktop catalog line breaks follow the light and dark previews", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(() => document.fonts.ready);
    const lines = await page.locator(".mp-hero__lead, .mp-card__title").evaluateAll(elements =>
      elements.map(el => {
        const range = document.createRange();
        const rows = new Map();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          for (let i = 0; i < node.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const y = range.getBoundingClientRect().top;
            rows.set(y, (rows.get(y) || "") + node.data[i]);
          }
        }
        return Array.from(rows.values(), row => row.trim());
      })
    );
    if (colorScheme === "light") {
      assert.match(lines[0][0], /pickup$/);
      assert.match(lines[0][1], /e-Transfer$/);
      assert.equal(lines[2][0], "Keychron Q1 Pro");
      assert.equal(lines[3][0], "Fellow Stagg EKG Pour-");
      assert.equal(lines[5][0], "Solid Walnut Dual-");
    } else {
      assert.equal(lines[2][0], "Keychron Q1 Pro Mechanical");
    }
  }
});

test("L2-081: first available item detail matches the archived light page heights", async (t) => {
  const page = await openMarketplace(t);
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator(".mp-card__trigger").first().click();
  await page.locator(".mp-detail-card").waitFor();
  for (const [width, height, expected] of [[390, 844, 1752], [768, 1024, 1753], [1280, 900, 1200]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), expected, String(width));
  }
});

for (const [state, width, height, theme] of [
  ["drawer", 390, 844, "light"],
  ["hover", 1280, 900, "light"],
  ["inquiry", 1280, 900, "light"],
  ["invalid", 1280, 900, "light"],
  ["inquiry", 768, 1024, "light"],
  ["inquiry", 390, 844, "light"],
  ["inquiry", 1280, 900, "dark"],
]) {
  test(`L2-081: repeatable ${state} captures at ${width} in ${theme}`, async (t) => {
    const page = await openMarketplace(t);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: theme });
    if (state === "drawer") {
      await page.locator(".mp-menu-btn").click();
    } else if (state === "hover") {
      await page.locator(".mp-card").first().hover();
    } else {
      await page.locator(".mp-card__trigger").first().click();
      await page.locator("[data-contact-seller]").click();
      if (state === "invalid") await page.locator('button[type="submit"]').click();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(document.getAnimations().filter(a =>
        Number.isFinite(a.effect.getComputedTiming().endTime)
      ).map(a => a.finished));
    });
    const capture = () => capturePreview(page);
    const first = await capture();
    assert.ok(first.equals(await capture()), "consecutive screenshots changed");
  });
}

test("L2-081: mobile catalog heading, introduction and highlights match navigation states", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.fonts.ready);
  const layout = () => page.evaluate(() => {
    const lines = selector => {
      const element = document.querySelector(selector);
      return Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight));
    };
    const rows = new Set([...document.querySelectorAll(".mp-stat")].map(stat => stat.offsetTop));
    return [lines(".mp-hero h1"), lines(".mp-hero__lead"), rows.size];
  });
  await page.emulateMedia({ colorScheme: "light" });
  assert.deepEqual(await layout(), [1, 5, 2]);
  await page.click(".mp-menu-btn");
  assert.deepEqual(await layout(), [2, 4, 1]);
  await page.click(".mp-menu-btn");
  assert.deepEqual(await layout(), [1, 5, 2]);
  await page.emulateMedia({ colorScheme: "dark" });
  assert.deepEqual(await layout(), [2, 4, 1]);
});

test("L2-081: compact catalog typography follows navigation and theme", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  const typography = () => page.evaluate(() => {
    const style = selector => getComputedStyle(document.querySelector(selector));
    return [
      style(".mp-hero__lead").fontFamily.split(",")[0],
      style(".mp-hero h1").fontFamily.split(",")[0],
      style(".mp-stat__num").fontFamily.split(",")[0],
      style(".mp-input--search").fontSize,
      style(".mp-select").fontSize,
    ];
  });
  const closed = await typography();
  const compact = ["system-ui", "Georgia", "Consolas", "15px", "15px"];
  await page.click(".mp-menu-btn");
  assert.deepEqual(await typography(), compact);
  await page.click(".mp-menu-btn");
  assert.deepEqual(await typography(), closed);
  await page.emulateMedia({ colorScheme: "dark" });
  assert.deepEqual(await typography(), compact);
  await page.setViewportSize({ width: 768, height: 1024 });
  assert.deepEqual(await typography(), closed);
});

test("L2-081: Include sold preserves spacing across sizes and themes", async (t) => {
  const page = await openMarketplace(t);
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const spacing = await page.locator(".mp-toggle").evaluate(toggle => {
        const style = getComputedStyle(toggle);
        return [style.paddingInline, style.gap, style.minHeight, getComputedStyle(toggle.querySelector("input")).margin];
      });
      assert.deepEqual(spacing, ["12px", "10px", "44px", "0px"], colorScheme + " at " + width);
    }
  }
});

test("L2-081: dark desktop catalog, specifications and payment controls match the renders", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  const style = (selector, property) => page.locator(selector).first().evaluate(
    (element, key) => getComputedStyle(element)[key], property,
  );
  const actual = [
    await style(".mp-hero h1", "fontFamily"),
    await style(".mp-stat", "minWidth"),
    await style(".mp-input--search", "fontSize"),
  ];
  await page.locator(".mp-card__trigger").first().click();
  actual.push(await style(".mp-specs__list", "listStyleType"));
  await page.locator("[data-contact-seller]").click();
  actual.push(await style("legend.mp-label", "padding"), await style(".mp-radio-card input", "margin"));
  assert.deepEqual(actual, ["Georgia, serif", "108px", "15px", "none", "0px", "3px 0px 0px"]);
});

test("L2-081: light specifications and payment controls align at all reference widths", async (t) => {
  const page = await openMarketplace(t);
  await page.emulateMedia({ colorScheme: "light" });
  const widths = [390, 768, 1280];
  const actual = [];
  await page.locator(".mp-card__trigger").first().click();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    actual.push(await page.locator(".mp-specs__list").evaluate(list => {
      const style = getComputedStyle(list);
      return [style.listStyleType, style.paddingLeft];
    }));
  }
  await page.locator("[data-contact-seller]").click();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    actual.push([
      await page.locator(".mp-fieldset legend").first().evaluate(el => getComputedStyle(el).padding),
      await page.locator(".mp-radio-card input").first().evaluate(el => getComputedStyle(el).margin),
    ]);
  }
  assert.deepEqual(actual, [
    ...widths.map(() => ["none", "20px"]),
    ...widths.map(() => ["0px", "3px 0px 0px"]),
  ]);
});

test("L2-081: light inquiry keeps payment together and uses system text for buyer entries", async (t) => {
  const page = await openMarketplace(t);
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator(".mp-card__trigger").first().click();
  await page.locator("[data-contact-seller]").click();
  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    if (width >= 768) {
      const lines = await page.locator(".mp-inquiry-header p").evaluate(el => {
        const range = document.createRange();
        range.setStart(el.firstChild, 0);
        range.setEnd(el.firstChild, el.textContent.indexOf(", and a local"));
        return range.getClientRects().length;
      });
      assert.equal(lines, 1, "keep CAD payment on the first line at " + width);
    }
    const families = await page.locator(".mp-form-card .mp-input, .mp-form-card textarea")
      .evaluateAll(fields => fields.map(field => getComputedStyle(field).fontFamily));
    assert.equal(families.length, 4);
    for (const family of families) assert.match(family, /^system-ui/);
  }
});

test("L2-081: light desktop search and Condition align with the catalog preview", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => document.fonts.ready);
  const search = await page.locator(".mp-input--search").boundingBox();
  const condition = await page.getByRole("group", { name: "Condition" }).boundingBox();
  assert.deepEqual(
    [search.x + search.width, condition.x, condition.width].map(Math.round),
    [993, 1007, 186],
  );
  assert.equal(Math.round((await page.locator("#mp-sort").boundingBox()).x), 437);
  const labels = await page.locator(".mp-filter-panel .mp-label").evaluateAll(
    elements => elements.map(element => getComputedStyle(element).fontFamily),
  );
  assert.ok(labels.length && labels.every(font => font.startsWith("system-ui")));
});

test("L2-081: desktop light card descriptions use the preview measure without moving card footers", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator("#mp-include-sold").check();
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(() => document.fonts.ready);
    const descriptions = await page.locator(".mp-card__desc").evaluateAll(nodes =>
      nodes.map(node => {
        const style = getComputedStyle(node);
        return [style.fontSize, style.lineHeight, node.offsetHeight];
      })
    );
    assert.ok(descriptions.length > 6);
    for (const metrics of descriptions) {
      assert.deepEqual(metrics, [colorScheme === "light" ? "15px" : "14px", "21px", 42]);
    }
  }
});

test("L2-081: desktop Sort and Include sold keep their preview bounds in both states", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.evaluate(() => document.fonts.ready);
  for (const checked of [false, true]) {
    await page.getByLabel("Include sold").setChecked(checked);
    const sort = await page.getByLabel("Sort by").boundingBox();
    const toggle = await page.locator(".mp-toggle").boundingBox();
    assert.deepEqual([sort.width, toggle.x, toggle.width].map(Math.round), [183, 634, 136]);
    assert.equal(toggle.x - sort.x - sort.width, 14);
    const fonts = await page.locator('label[for="mp-sort"], #mp-sort, .mp-toggle')
      .evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fontFamily));
    assert.deepEqual(fonts, [fonts[0], fonts[0], fonts[0]]);
  }
});

test("L2-081: light desktop catalog supporting text uses the description typeface", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  for (const checked of [false, true]) {
    await page.getByLabel("Include sold").setChecked(checked);
    const expected = await page.locator(".mp-card__desc").first().evaluate(node => getComputedStyle(node).fontFamily);
    for (const selector of [".mp-card__cat", ".mp-card__foot"]) {
      const fonts = await page.locator(selector).evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fontFamily));
      assert.deepEqual([...new Set(fonts)], [expected], selector);
    }
  }
});

test("L2-081: light desktop catalog introduction and result count follow the filter labels", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  for (const sold of [false, true]) {
    await page.locator("#mp-include-sold").setChecked(sold);
    const label = await page.locator(".mp-filter-panel .mp-label").first().evaluate(el => getComputedStyle(el).fontFamily);
    for (const selector of [".mp-hero__lead", ".mp-results-count"]) {
      assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el).fontFamily), label, selector);
    }
  }
});

test("L2-081: desktop catalog footer uses pickup typography without wrapping", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    for (const sold of [false, true]) {
      await page.locator("#mp-include-sold").setChecked(sold);
      const pickup = await page.locator(".mp-card__pickup").first().evaluate(el => getComputedStyle(el).fontFamily);
      const footer = await page.locator(".mp-footer").evaluate(el => ({
        font: getComputedStyle(el).fontFamily,
        rows: new Set([...el.querySelectorAll(".mp-footer__item")].map(item => item.offsetTop)).size,
      }));
      assert.deepEqual(footer, { font: pickup, rows: 1 });
    }
  }
});

test("L2-081: desktop no-results guidance matches the result count and clears cleanly", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const colorScheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme });
    await page.locator("#mp-search").fill("zzznomatch");
    const family = el => getComputedStyle(el).fontFamily;
    assert.equal(
      await page.locator(".mp-empty-state p").evaluate(family),
      await page.locator(".mp-results-count").evaluate(family),
    );
    await page.getByRole("button", { name: "Clear filters" }).click();
    await page.locator(".mp-card").first().waitFor();
    assert.equal(await page.locator("#mp-search").inputValue(), "");
  }
});

test("L2-081: light desktop catalog titles stay bold and clear of prices with sold items", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("#mp-include-sold").check();
  await page.evaluate(() => document.fonts.ready);
  const titles = await page.locator(".mp-card__head").evaluateAll(heads => heads.map(head => {
    const title = head.querySelector(".mp-card__title");
    const price = head.querySelector(".mp-price");
    return {
      weight: getComputedStyle(title).fontWeight,
      gap: price.getBoundingClientRect().left - title.getBoundingClientRect().right,
      fits: head.scrollWidth <= head.clientWidth,
    };
  }));
  assert.ok(titles.length > 6);
  for (const title of titles) {
    assert.equal(title.weight, "700");
    assert.ok(title.gap >= 12 && title.fits);
  }
});

test("L2-081: light desktop catalog inventory stays on one line beside Catalog", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  for (const sold of [false, true]) {
    await page.locator("#mp-include-sold").setChecked(sold);
    await page.evaluate(() => document.fonts.ready);
    const summary = page.locator(".mp-nav__pill");
    assert.match(await summary.innerText(), /6 available.*2 sold/);
    const metrics = await summary.evaluate(el => ({
      family: getComputedStyle(el).fontFamily,
      gap: el.getBoundingClientRect().left - el.previousElementSibling.getBoundingClientRect().right,
      fits: el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().height <= 29,
    }));
    assert.match(metrics.family, /^"Lucida Console",/);
    assert.ok(metrics.gap > 0 && metrics.fits);
  }
});

test("L2-081: light desktop card prices match the inventory typeface without crowding titles", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  for (const sold of [false, true]) {
    await page.locator("#mp-include-sold").setChecked(sold);
    await page.evaluate(() => document.fonts.ready);
    const cards = await page.locator(".mp-card__head").evaluateAll(heads => {
      const family = getComputedStyle(document.querySelector(".mp-nav__pill")).fontFamily;
      return heads.map(head => {
        const price = head.querySelector(".mp-price");
        const style = getComputedStyle(price);
        return {
          matches: style.fontFamily === family,
          numeric: style.fontVariantNumeric,
          lines: price.offsetHeight / parseFloat(style.lineHeight),
          fits: price.scrollWidth <= price.clientWidth && head.scrollWidth <= head.clientWidth,
        };
      });
    });
    assert.equal(cards.length, sold ? 8 : 6);
    for (const card of cards) {
      assert.ok(card.matches, "price and inventory fonts differ");
      assert.equal(card.numeric, "tabular-nums");
      assert.equal(card.lines, 1);
      assert.ok(card.fits);
    }
  }
});

test("L2-081: light desktop search keeps preview typography and bounds through reset", async (t) => {
  const page = await openMarketplace(t);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "light" });
  const search = page.getByRole("searchbox", { name: "Search items" });
  await page.evaluate(() => document.fonts.ready);
  const bounds = await search.boundingBox();
  const check = async () => {
    const metrics = await search.evaluate(input => {
      const style = getComputedStyle(input);
      return [style.fontFamily.split(",")[0], style.fontSize, input.clientWidth >= input.scrollWidth];
    });
    assert.deepEqual(metrics, ["Arial", "16px", true]);
    assert.deepEqual(await search.boundingBox(), bounds);
  };
  await check();
  await search.focus();
  await check();
  await search.fill("zzznomatch");
  await check();
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await search.inputValue(), "");
  await check();
});
