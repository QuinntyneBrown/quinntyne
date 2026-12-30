// Acceptance Test
// Traces to: L2-074, L2-075, L2-076, L2-077
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { existsSync, readdirSync, readFileSync } from "node:fs";

async function openLocalPage(t, relativePath) {
  const url = pathToFileURL(relativePath);
  assert.ok(existsSync(url), "missing built file: " + relativePath);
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

test("L2-076: strict coaching inquiry validation, boundaries, defaults and header-injection defense", async () => {
  const mod = await import("../src/inquiry.js");
  const {
    buildCoachingInquiry,
    TRACK_OPTIONS,
    SESSION_OPTIONS,
    EXPERIENCE_LEVEL_OPTIONS,
    DEFAULT_CONTACT_EMAIL,
  } = mod;

  assert.match(DEFAULT_CONTACT_EMAIL, /@example\.org$/);
  assert.ok(TRACK_OPTIONS.length >= 3);
  assert.ok(SESSION_OPTIONS.length >= 3);
  assert.ok(EXPERIENCE_LEVEL_OPTIONS.length >= 3);

  const validBase = {
    name: "N".repeat(70),
    email: "learner@example.org",
    track: TRACK_OPTIONS[1],
    session: SESSION_OPTIONS[2],
    experienceLevel: EXPERIENCE_LEVEL_OPTIONS[1],
    goals: "?&bcc=evil@example.org&cc=spy@example.org\n<script>".padEnd(
      500,
      "x",
    ),
    availability: "",
  };

  const check = (overrides) =>
    buildCoachingInquiry({ ...validBase, ...overrides }, DEFAULT_CONTACT_EMAIL);

  const invalidCases = [
    [{ name: "" }, "name"],
    [{ name: "   " }, "name"],
    [{ name: "n".repeat(71) }, "name"],
    [{ email: "" }, "email"],
    [{ email: "not-an-email" }, "email"],
    [{ email: "a@b.c\r\n" }, "email"],
    [{ email: "a\nb@example.org" }, "email"],
    [{ email: "a".repeat(109) + "@example.org" }, "email"],
    [{ track: "Unknown track" }, "track"],
    [{ session: "Unknown session" }, "session"],
    [{ experienceLevel: "Unknown level" }, "experienceLevel"],
    [{ goals: "" }, "goals"],
    [{ goals: "   " }, "goals"],
    [{ goals: "g".repeat(501) }, "goals"],
  ];

  for (const [override, field] of invalidCases) {
    const res = check(override);
    assert.equal(res.href, undefined, "expected no href for invalid " + field);
    assert.ok(res.errors[field], "expected error on field " + field);
  }

  // Exact lower/upper valid boundaries
  const minValid = check({
    name: "A",
    email: "a@b.co",
    goals: "G",
    availability: "   ",
  });
  assert.ok(minValid.href);
  assert.deepEqual(minValid.errors, {});

  const maxValid = check({});
  assert.ok(maxValid.href);
  assert.ok(
    maxValid.href.startsWith(
      "mailto:" + DEFAULT_CONTACT_EMAIL + "?subject=Coaching%20inquiry",
    ),
  );
  const parsed = new URL(maxValid.href);
  assert.deepEqual([...parsed.searchParams.keys()], ["subject", "body"]);
  assert.ok(parsed.searchParams.get("body").includes(validBase.goals));
  assert.match(parsed.searchParams.get("body"), /Availability: Flexible/);
  assert.ok(parsed.searchParams.get("body").includes(validBase.track));
  assert.ok(parsed.searchParams.get("body").includes(validBase.session));
  assert.ok(
    parsed.searchParams.get("body").includes(validBase.experienceLevel),
  );

  // Explicit availability preserved
  const customAvail = check({ availability: "Tue/Thu evenings ET" });
  assert.match(
    new URL(customAvail.href).searchParams.get("body"),
    /Availability: Tue\/Thu evenings ET/,
  );
});

test("L2-074, L2-075, L2-076: tracks -> sessions -> tailored inquiry preservation, validation and zero storage", async (t) => {
  const p = await openLocalPage(t, "dist/coaching/index.html");

  // Overview & Tracks (L2-074)
  const tracks = p.locator("[data-track-card]");
  assert.ok((await tracks.count()) >= 3, "expected at least 3 tracks");
  const bodyText = await p.locator("main").innerText();
  assert.match(bodyText, /Software Developer Foundations/);
  assert.match(bodyText, /Product Engineering & Architecture/);
  assert.match(bodyText, /Career Transition & Interview Readiness/);
  // Realistic outcomes guardrail: zero fabricated job guarantees
  assert.doesNotMatch(bodyText, /guaranteed job|100% placement/i);
  // Zero checkout controls
  assert.equal(await p.locator('button:has-text("Checkout"), button:has-text("Pay now")').count(), 0);

  // Per-track CTA opens Inquiry with that track preselected
  await tracks.nth(1).locator("[data-track-inquire]").click();
  await p.locator('select[name="track"]').waitFor();
  assert.equal(
    await p.locator('select[name="track"]').inputValue(),
    "Product Engineering & Architecture",
  );

  // Navigate back to Overview & Tracks, open Sessions from Track 3 preserving track
  await p.locator("header nav").getByText("Overview & Tracks", { exact: true }).click();
  await tracks.nth(2).locator("[data-track-sessions]").click();

  // Sessions screen (L2-075)
  const sessions = p.locator("[data-session-card]");
  assert.ok((await sessions.count()) >= 3, "expected at least 3 session formats");
  const sessionsText = await p.locator("main").innerText();
  assert.match(sessionsText, /1:1 Diagnostic & Code Review/);
  assert.match(sessionsText, /Ongoing Weekly\/Biweekly Mentorship/);
  assert.match(sessionsText, /Architecture & Portfolio Sprint/);
  assert.match(sessionsText, /CAD/);
  assert.match(
    await p.locator("[data-active-track]").innerText(),
    /Career Transition & Interview Readiness/,
  );

  // Per-session CTA opens Inquiry preserving selected track AND setting selected session
  await sessions.nth(2).locator("[data-session-inquire]").click();
  assert.equal(
    await p.locator('select[name="track"]').inputValue(),
    "Career Transition & Interview Readiness",
  );
  assert.equal(
    await p.locator('select[name="session"]').inputValue(),
    "Architecture & Portfolio Sprint",
  );

  // Client-side validation failure blocks mailto and associates ARIA alerts
  await p.locator('button[type="submit"]').click();
  assert.equal(await p.locator('[aria-invalid="true"]').count(), 3);
  assert.equal(await p.locator('[data-mailto-draft]').count(), 0);

  // Fill valid inquiry (leaving availability blank so it defaults to Flexible)
  await p.getByLabel(/Your name/i).fill("Jordan Taylor");
  await p.getByLabel(/Email address/i).fill("jordan@example.org");
  await p
    .getByLabel(/Experience level/i)
    .selectOption("Junior developer (0–2 years)");
  await p
    .getByLabel(/Goals/i)
    .fill("Preparing architecture case studies and code walkthroughs for product engineering roles.");
  await p.locator('button[type="submit"]').click();

  const draftLink = p.locator("[data-mailto-draft]");
  await draftLink.waitFor();
  const href = await draftLink.getAttribute("href");
  assert.ok(href.startsWith("mailto:coaching@example.org?subject=Coaching%20inquiry"));
  const url = new URL(href);
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.match(url.searchParams.get("body"), /Track: Career Transition & Interview Readiness/);
  assert.match(url.searchParams.get("body"), /Session format: Architecture & Portfolio Sprint/);
  assert.match(url.searchParams.get("body"), /Experience level: Junior developer/);
  assert.match(url.searchParams.get("body"), /Availability: Flexible/);

  // Zero browser storage
  const storageCount = await p.evaluate(
    () => localStorage.length + sessionStorage.length + (document.cookie ? 1 : 0),
  );
  assert.equal(storageCount, 0);
});

test("L2-076: fallback email clipboard Copy, Selected fallback and restarting 2500ms reset timer", async (t) => {
  const p = await openLocalPage(t, "dist/coaching/inquiry.html");

  const emailText = await p.locator("#coaching-email").innerText();
  assert.match(emailText, /@example\.org$/);

  await p.clock.install();

  // Clipboard success + restarting 2500ms timer
  await p.evaluate(() => {
    window.__copied = null;
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.__copied = text) },
      configurable: true,
    });
  });

  const copyBtn = p.locator("[data-copy-email]");
  await copyBtn.click();
  assert.equal((await copyBtn.innerText()).trim(), "Copied");
  assert.equal(await p.evaluate(() => window.__copied), emailText);

  await p.clock.fastForward(1900);
  await copyBtn.click();
  await p.clock.fastForward(1800);
  assert.equal((await copyBtn.innerText()).trim(), "Copied");
  await p.clock.fastForward(800);
  assert.equal((await copyBtn.innerText()).trim(), "Copy");

  // Clipboard unavailable -> DOM Selection fallback -> Selected -> resets after 2500ms
  await p.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
  });

  await copyBtn.click();
  assert.equal((await copyBtn.innerText()).trim(), "Selected");
  const selected = await p.evaluate(() => window.getSelection()?.toString() || "");
  assert.equal(selected, emailText);
  await p.clock.fastForward(2500);
  assert.equal((await copyBtn.innerText()).trim(), "Copy");
});

test("L2-077: coaching screens responsive across 320-1280px, keyboard drawer and WCAG 2.1 A/AA in both themes", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  const external = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  t.after(() => assert.deepEqual(external, []));

  const screens = ["home", "sessions", "inquiry"];
  const violations = [];

  for (const screen of screens) {
    const url = pathToFileURL("dist/coaching/" + screen + ".html");
    assert.ok(existsSync(url), "missing screen " + screen);
    await p.goto(url.href);
    await p.locator("main").waitFor();
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });

    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      for (const width of [320, 360, 576, 768, 992, 1200, 1280]) {
        await p.setViewportSize({ width, height: 820 });
        const fits = await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        );
        assert.ok(fits, `${screen} ${colorScheme} overflows at ${width}px`);
      }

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
      for (const err of result) violations.push(`${colorScheme} ${screen}: ${err}`);
    }
  }

  // Mobile keyboard menu drawer opens and closes on Escape
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto(pathToFileURL("dist/coaching/home.html").href);
  const toggle = p.locator('button[aria-label="Open menu"]');
  await toggle.click();
  await p.locator('button[aria-label="Close menu"]').waitFor();
  await p.keyboard.press("Escape");
  await p.locator('button[aria-label="Open menu"]').waitFor();

  assert.equal(violations.join("\n"), "");
});

test("L2-077: coaching HTML mocks pass phone/desktop layout and WCAG 2.1 A/AA in both themes", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  await p.emulateMedia({ reducedMotion: "reduce" });
  const mockDir = "apps/public-sites/coaching/docs/mocks";
  const files = readdirSync(mockDir).filter(
    (f) => f.endsWith(".html") && f !== "index.html",
  );
  assert.ok(files.length >= 4, "expected coaching HTML mocks");

  const violations = [];
  for (const file of files) {
    const baseUrl = pathToFileURL(mockDir + "/" + file).href;
    for (const theme of ["light", "dark"]) {
      await p.goto(`${baseUrl}?theme=${theme}&chrome=0`);
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      for (const width of [360, 1280]) {
        await p.setViewportSize({ width, height: 820 });
        const fits = await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        );
        assert.ok(fits, `mock ${file} ${theme} overflows at ${width}px`);
      }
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
      for (const err of result) violations.push(`mock ${theme} ${file}: ${err}`);
    }
  }
  assert.equal(violations.join("\n"), "");
});

test("L2-077: coaching delivers readable HTML before hydration with strict CSP headers", async (t) => {
  const headers = readFileSync("dist/coaching/_headers", "utf8");
  assert.match(headers, /connect-src 'none'/);
  assert.match(headers, /form-action 'none'/);
  assert.ok(!headers.includes("blob:"));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(pathToFileURL("dist/coaching/index.html").href);
  assert.ok(await page.locator("main#main").isVisible());
  assert.ok((await page.locator("main").innerText()).trim());
  assert.ok(await page.evaluate(() => document.querySelector('meta[name="description"]')?.content?.trim()));
});
