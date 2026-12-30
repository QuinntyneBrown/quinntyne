// Acceptance Test
// Traces to: L2-048, L2-049, L2-050, L2-051, L2-052, L2-053, L2-054, L2-058, L2-061, L2-069
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { inquiry } from "../src/inquiry.js";

async function openSite(t) {
  const url = pathToFileURL("dist/portfolio/index.html");
  assert.ok(existsSync(url), "missing portfolio build");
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

test("strict inquiry boundaries and percent encoding", () => {
  const form = {
    name: "N".repeat(70),
    reply: "a@example.org",
    session: "Portrait",
    notes: "?&bcc=abc\n<script>".padEnd(380, "x"),
  };
  const build = (values) =>
    inquiry({ ...form, ...values }, "artist@example.org");
  for (const invalid of [
    { name: " " },
    { name: "n".repeat(71) },
    { reply: "a@b.c\r\n" },
    { notes: " " },
    { notes: "x".repeat(381) },
    { session: "Unknown" },
  ])
    assert.ok(!build(invalid).href);
  const url = new URL(build({}).href);
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.ok(url.searchParams.get("body").includes(form.notes));
  assert.match(url.searchParams.get("body"), /Preferred date: Flexible/);
});

test("portfolio carousel, series, gallery, viewer and inquiry validation", async (t) => {
  const p = await openSite(t);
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

test("L2-054: selected work actions retain readable text on hover", async (t) => {
  const p = await openSite(t);
  const actions = [
    p.getByRole("button", { name: "Selected work" }),
    p.getByRole("button", { name: "Inquire" }),
    p.getByRole("button", { name: "View collection" }),
  ];
  for (const [colorScheme, expected] of [
    ["light", "rgb(177, 57, 26)"],
    ["dark", "rgb(255, 137, 109)"],
  ]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const action of actions) {
      await action.hover();
      assert.equal(await action.evaluate((element) => getComputedStyle(element).color), expected);
    }
  }
});

test("L2-048: selected work keeps the larger image source for the wide hero", async (t) => {
  const p = await openSite(t);
  const images = p.locator(".hero-photos img");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.reload();
  assert.match(await images.first().evaluate(async (img) => {
    await img.decode();
    return img.currentSrc;
  }), /-400\.webp$/);

  await p.setViewportSize({ width: 1280, height: 900 });
  await p.reload();
  const photos = await images.evaluateAll((elements) =>
    Promise.all(elements.map(async (img) => {
      await img.decode();
      return { source: img.currentSrc, width: img.naturalWidth };
    })),
  );
  assert.equal(photos.length, 2);
  for (const { source, width } of photos) {
    assert.match(source, /-2000\.webp$/);
    assert.ok(width >= 1200, `Desktop hero source is only ${width}px wide`);
  }
});

test("L2-051: lightbox selection and keyboard focus remain distinct in both themes", async (t) => {
  const p = await openSite(t);
  const url = pathToFileURL("dist/portfolio/lightbox.html").href;
  for (const [colorScheme, focusColor] of [
    ["light", "rgb(228, 71, 36)"],
    ["dark", "rgb(255, 137, 109)"],
  ]) {
    await p.emulateMedia({ colorScheme });
    await p.goto(url);
    const selected = p.locator(".view-strip button[aria-current=true]");
    assert.equal(
      await selected.evaluate((button) => getComputedStyle(button).outlineColor),
      "rgb(248, 247, 242)",
    );
    await p.keyboard.press("Tab");
    await selected.focus();
    assert.equal(
      await selected.evaluate((button) => getComputedStyle(button).outlineColor),
      focusColor,
    );
  }
});

test("L2-054: inquiry placeholders use theme-appropriate contrast", async (t) => {
  const p = await openSite(t);
  await p.goto(pathToFileURL("dist/portfolio/inquiry.html").href);
  for (const [colorScheme, color] of [
    ["light", "rgb(110, 113, 104)"],
    ["dark", "rgb(200, 201, 194)"],
  ]) {
    await p.emulateMedia({ colorScheme });
    const fields = [p.getByPlaceholder("Full name"), p.locator("textarea")];
    for (const field of fields) {
      assert.equal(
        await field.evaluate(
          (input) => getComputedStyle(input, "::placeholder").color,
        ),
        color,
      );
    }
  }
});

test("portfolio responsive screens in both themes", async (t) => {
  const p = await openSite(t);
  for (const screen of [
    "home",
    "collections",
    "gallery",
    "lightbox",
    "about",
    "inquiry",
  ]) {
    await p.goto(pathToFileURL("dist/portfolio/" + screen + ".html").href);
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

test("lightbox swipe threshold is strict", async (t) => {
  const p = await openSite(t);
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

test("portfolio pages pass automated WCAG A and AA checks", async (t) => {
  const b = await chromium.launch();
  t.after(() => b.close());
  const p = await b.newPage();
  const violations = new Set();
  for (const screen of readdirSync("dist/portfolio").filter(
    (n) => n.endsWith(".html") && n !== "index.html",
  )) {
    await p.goto(pathToFileURL("dist/portfolio/" + screen).href);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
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
            v.nodes[0].failureSummary.slice(0, 120),
        ),
      );
      for (const error of result)
        violations.add("portfolio " + colorScheme + " " + screen + " " + error);
    }
  }
  assert.equal([...violations].join("\n"), "");
});

test("portfolio static HTML and CSP headers are self-contained", async (t) => {
  const headers = readFileSync("dist/portfolio/_headers", "utf8");
  assert.match(headers, /connect-src 'none'/);
  assert.match(headers, /form-action 'none'/);
  assert.ok(!headers.includes("blob:"));
  const b = await chromium.launch();
  t.after(() => b.close());
  const p = await b.newPage({ javaScriptEnabled: false });
  await p.goto(pathToFileURL("dist/portfolio/index.html").href);
  assert.ok((await p.locator("main").innerText()).trim());
});

test("portfolio critical scripts and styles fit the transfer budget", () => {
  const bytes = ["js", "css"].reduce(
    (n, type) =>
      n + gzipSync(readFileSync("dist/portfolio/site." + type)).length,
    0,
  );
  console.log("portfolio", bytes);
  assert.ok(bytes <= 150000);
});

test("portfolio backlog links stay within app and cover L2-048..054 and J54..J59", () => {
  const appRoot = resolve("apps/public-sites/portfolio");
  const root = "apps/public-sites/portfolio/docs/issues/";
  const index = readFileSync(root + "README.md", "utf8");
  const ids = new Set();
  for (const file of readdirSync(root).filter((f) => /^\d{3}-/.test(f))) {
    assert.ok(index.includes("(" + file + ")"), file);
    const body = readFileSync(root + file, "utf8");
    assert.equal(body.match(/^\*\*Status:\*\*/gm)?.length, 1, file);
    for (const [, link] of body.matchAll(/\]\(([^)#]+)/g)) {
      if (/^https?:\/\//.test(link)) continue;
      const target = resolve(root, link);
      assert.ok(target.startsWith(appRoot + sep), `Cross-app link: ${link}`);
      assert.ok(existsSync(target), `Missing link: ${link}`);
    }
    if (!body.includes("**Type:** Slice")) continue;
    for (const id of body.match(/L2-\d{3}|J\d{2}/g) || []) ids.add(id);
  }
  for (let n = 48; n <= 54; n++) assert.ok(ids.has("L2-0" + n), "L2-0" + n);
  for (let n = 54; n <= 59; n++) assert.ok(ids.has("J" + n), "J" + n);
});
