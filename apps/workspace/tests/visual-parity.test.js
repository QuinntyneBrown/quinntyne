// Acceptance Test
// Traces to: L2-091, L2-092
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = JSON.parse(readFileSync(new URL("../tools/visual-parity.json", import.meta.url)));
const [map, audit] = workflow.cards;

test("external mapping requires both MCP calls and derives coverage per app", () => {
  assert.equal(workflow.externalOnly, true);
  assert.equal(workflow.localOnly, false);
  const repository = workflow.parameters.find(p => p.name === "repository");
  assert.match(repository.wizard.example, /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/);
  for (const term of ["Magic Patterns MCP", "preview_design", "read_file", "list_files", "checkpoint.json", "frameId", "SHA-256", "fail closed"]) {
    assert.ok(map.prompt.includes(term), term);
  }
  assert.doesNotMatch(map.prompt, /\b\d+ (?:approved )?(?:frames|screens)\b|prior durable artifacts from job/i);
  assert.deepEqual([...new Set(workflow.cards.flatMap(c => [...c.prompt.matchAll(/{{(\w+)}}/g)].map(m => m[1])))].sort(),
    workflow.parameters.map(p => p.name).sort());
});

test("the first job publishes tested improvements before the full audit", () => {
  assert.match(map.prompt, /^@github-checkpoints\n[^]+\n@task\n./);
  assert.deepEqual(map.after, []);
  assert.equal(map.reviewOnly ?? false, false);
  assert.equal(map.pushBranch, false, "Tutti job branches are separate from main");
  for (const term of ["npm test", "git push origin HEAD:main", "git merge-base --is-ancestor", "before the next independent", "candidate.patch", "governingTarget"]) {
    assert.ok(map.prompt.includes(term), term);
  }
  for (const card of workflow.cards) {
    assert.doesNotMatch(card.prompt, /no pushes|never push|do not push|patch.only|all \d+ screens/i);
  }
});

test("independent audit checks the pushed revision against pinned evidence", () => {
  assert.deepEqual(workflow.cards.map(c => c.id), [1, 2]);
  assert.deepEqual(audit.after, [map.id]);
  assert.deepEqual(audit.filesFrom, [map.id]);
  for (const term of ["matrix.json", "references.zip", "checkpoint.json", "governingTarget", "origin/main"]) {
    assert.ok(map.prompt.includes(term) && audit.prompt.includes(term), term);
  }
  assert.match(audit.prompt, /zero differing pixels.*all tests green/);
  assert.match(audit.prompt, /100% only for the complete verified matrix/);
});

test("L2-091 AC3 separates incomplete rows from replay candidates at both stages", async () => {
  for (const card of workflow.cards) {
    assert.match(card.prompt, /check-replay\.mjs/);
    assert.match(card.prompt, /inventory-only/);
    assert.match(card.prompt, /native-cases\.mjs/);
  }
  const { checkReplay } = await import("../tools/check-replay.mjs");
  const row = {
    id: "today", route: "/today", state: "populated",
    viewport: { width: 1280, height: 900, dpr: 1 }, theme: "light",
    fixture: "tasks", clock: "2026-12-30T10:00:00Z",
    fixtureSha256: "a".repeat(64), referenceSha256: "b".repeat(64),
  };
  const report = await checkReplay([row,
    { ...row, id: "fallback", status: "inventory-only", viewport: null, theme: null },
    { ...row, id: "missing", fixtureSha256: "bad", referenceSha256: null, clock: "today" },
    { ...row, id: "reference", status: "reference-only" },
  ]);
  assert.deepEqual(report.ready, ["today"]);
  assert.deepEqual(report.gaps.map(g => g.id), ["fallback", "missing", "reference"]);
  assert.ok(report.gaps[0].missing.includes("theme"));
  assert.ok(report.gaps[0].missing.includes("width"));
  assert.deepEqual(report.gaps[1].missing.sort(), ["clock", "fixtureSha256", "referenceSha256"]);
  await assert.rejects(checkReplay([row, row]), /duplicate/);
  await assert.rejects(checkReplay([]), /empty/);
});

test("L2-091 AC3 CLI checks both files and preserves independent cases", async (t) => {
  const { createHash } = await import("node:crypto");
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const { fileURLToPath } = await import("node:url");
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(join(tmpdir(), "workspace-replay-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const digest = bytes => createHash("sha256").update(bytes).digest("hex");
  const fixture = '{"tasks":[]}';
  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  const row = {
    id: "today", route: "/today", state: "empty", theme: "light",
    viewport: { width: 1280, height: 900, dpr: 1 },
    fixture: "empty", clock: "2026-12-30T10:00:00Z",
    fixtureSha256: digest(fixture), referenceSha256: digest(image),
  };
  for (const folder of ["fixtures", "references"]) mkdirSync(join(dir, folder));
  writeFileSync(join(dir, "fixtures", digest(fixture) + ".json"), fixture);
  writeFileSync(join(dir, "references", digest(image) + ".png"), image);
  writeFileSync(join(dir, "references", digest("other") + ".png"), image);
  const matrix = join(dir, "matrix.json");
  const run = cases => {
    writeFileSync(matrix, JSON.stringify({ cases }));
    return spawnSync(process.execPath, [fileURLToPath(new URL("../tools/check-replay.mjs", import.meta.url)), matrix], { encoding: "utf8" });
  };
  const result = run([row, { ...row, id: "missing", fixtureSha256: digest("missing") },
    { ...row, id: "changed", referenceSha256: digest("other") }]);
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { ready: ["today"], gaps: [
    { id: "missing", missing: ["fixture file"] },
    { id: "changed", missing: ["reference file"] },
  ] });
  assert.equal(run([row]).status, 0);
  const broken = Buffer.from('{"tasks":');
  const truncated = image.subarray(0, 40);
  writeFileSync(join(dir, "fixtures", digest(broken) + ".json"), broken);
  writeFileSync(join(dir, "references", digest(truncated) + ".png"), truncated);
  const malformed = run([row,
    { ...row, id: "bad-data", fixtureSha256: digest(broken) },
    { ...row, id: "bad-image", referenceSha256: digest(truncated) },
  ]);
  assert.equal(malformed.status, 1, malformed.stdout);
  assert.deepEqual(JSON.parse(malformed.stdout), { ready: ["today"], gaps: [
    { id: "bad-data", missing: ["valid fixture JSON"] },
    { id: "bad-image", missing: ["decodable reference PNG"] },
  ] });
  for (const card of workflow.cards) {
    assert.match(card.prompt, /fixtures\/<digest>\.json/);
    assert.match(card.prompt, /parse fixture JSON and decode reference PNGs/);
  }
});

test("L2-091 AC3 restores the populated Today handoff across both themes", async t => {
  const fixture = JSON.parse(readFileSync(new URL("../tools/today-populated.json", import.meta.url)));
  const { createHash } = await import("node:crypto");
  const photo = readFileSync(new URL("../docs/mocks/assets/1470770841072-f978cf4d019e.jpg", import.meta.url));
  assert.equal(createHash("sha256").update(photo).digest("hex"), fixture.photoSha256);
  const { browser } = await import("./browser.js");
  // Partial tile updates vary at the rounded Add task edge across loads.
  const page = await browser(t, { args: ["--disable-partial-raster"] });

  await page.clock.setFixedTime(new Date(fixture.clock));
  const { nativeCases } = await import("../tools/native-cases.mjs");
  const cases = nativeCases(fixture);
  assert.equal(new Set(cases.map(c => c.id)).size, 39);
  for (const name of ["tab-hover", "tab-focus", "keyboard-focus", "add-task-invalid",
    "add-task-busy", "add-task-failed", "offline", "empty", "error", "loading"]) {
    assert.ok(cases.some(row => row.id === "today-" + name + "-1280x900-light"), name);
  }
  const first = new Map();
  const compared = new Set();
  const changed = [];
  for (const row of [...cases, ...cases]) {
    const { width, height, dpr } = row.viewport;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: row.theme, reducedMotion: "reduce" });
    await page.mouse.move(...row.pointer);
    const pending = Promise.withResolvers();
    const requested = Promise.withResolvers();
    async function capture() {
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const previous = first.get(row.id);
      const folder = process.env.TODAY_CAPTURE_DIR;
      const png = await page.screenshot({
        fullPage: true, animations: "disabled", caret: "hide", timeout: 30_000,
        path: folder && `${folder}/${row.id}-${previous ? "b" : "a"}.png`,
      });
      if (!previous) first.set(row.id, png);
      else {
        compared.add(row.id);
        if (!previous.equals(png)) changed.push(row.id);
      }
    }
    async function held() {
      let timer;
      try {
        await Promise.race([requested.promise, new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("No task request for " + row.id)), 8000);
        })]);
      } finally {
        clearTimeout(timer);
      }
    }
    const respond = async route => {
      const request = route.request();
      const key = new URL(request.url()).pathname.slice(5);
      if (!Object.hasOwn(row.responses, key)) return route.fallback();
      if (key === "tasks") {
        if (request.method() === row.hold) {
          requested.resolve();
          await pending.promise;
        }
        if (request.method() === "POST") {
          return route.fulfill({ status: row.postStatus, json: { error: "Synthetic task failure" } });
        }
        if (row.taskStatus) {
          return route.fulfill({ status: row.taskStatus, json: { error: "Synthetic loading failure" } });
        }
      }
      return route.fulfill({ json: row.responses[key] });
    };
    await page.route("**/api/photo/*/preview", route => route.fulfill({ body: photo, contentType: "image/jpeg" }));
    await page.route("**/api/*", respond);
    try {
      await page.goto(row.route + (row.query ?? ""), { waitUntil: "domcontentloaded" });
      assert.equal(await page.evaluate(() => devicePixelRatio), dpr);
      if (row.state === "empty") {
        await page.getByText("No tasks yet.").waitFor();
        assert.equal(await page.locator(".agenda a, .today-feature img, .today-approvals a").count(), 0);
        await capture();
        continue;
      }
      if (row.taskStatus) {
        await page.getByText(/Tasks unavailable/).waitFor();
        await capture();
        continue;
      }
      await page.locator(".agenda a").nth(2).waitFor();
      const agenda = await page.locator(".agenda").innerText();
      if (row.route === "/today") assert.match(agenda, /Family skating/);
      for (const event of row.responses.events) assert.ok(agenda.includes(event.title), row.id);
      if (row.route === "/calendar") {
        assert.equal(new URL(page.url()).searchParams.get("day"), "2026-12-29");
        await capture();
        continue;
      }
      await page.locator(".today-feature img").evaluate(img => img.decode());
      await page.locator(".today-approvals > a").nth(1).waitFor();
      await page.locator(".today-health a").waitFor();
      assert.equal(await page.locator(".today-approvals > a").count(), 2);
      // L2-003 AC1 — trailing icons must not shrink or change the link names.
      for (const [selector, size, count] of [[".agenda", 15, 3], [".today-approvals", 16, 2]]) {
        const icons = page.locator(selector + ' > a > svg[aria-hidden="true"]:last-child');
        assert.deepEqual(await icons.evaluateAll(nodes => nodes.map(node => {
          const { width, height } = node.getBoundingClientRect();
          return [width, height];
        })), Array(count).fill([size, size]), selector);
      }
      if (row.hold === "GET") {
        await held();
        assert.ok(await page.locator(".today-add").isDisabled());
        await capture();
        continue;
      }
      await page.locator(".tasks input").nth(2).waitFor();
      assert.equal(await page.locator(".tasks input").count(), 3);
      const tab = page.locator(".today-tabs").getByText("Life records");
      const dialog = page.locator("dialog[open]");
      const title = dialog.getByLabel("Task", { exact: true });
      const save = dialog.getByRole("button", { name: "Add task" });
      for (const action of row.actions) {
        switch (action) {
          case "Hover Life records":
            await tab.hover();
            assert.ok(await tab.evaluate(el => el.matches(":hover")));
            break;
          case "Move pointer": await page.mouse.move(1000, 80); break;
          case "Focus Life records": await tab.focus(); break;
          case "Tab": case "Shift+Tab": await page.keyboard.press(action); break;
          case "Add task":
            await page.locator("main .today-add").click();
            assert.equal(await title.inputValue(), "");
            break;
          case "Submit empty":
            await save.click();
            await dialog.getByText("Enter a value for task.").waitFor();
            break;
          case "Save draft":
            await title.fill(row.title);
            await save.click();
            if (row.hold === "POST") {
              await held();
              assert.ok(await save.isDisabled());
            } else {
              await dialog.getByText(/Could not save/).waitFor();
            }
            break;
          case "Disconnect":
            await page.context().setOffline(true);
            await page.getByText(/Offline.*Saved copy/).first().waitFor();
            break;
          default: assert.fail(action);
        }
      }
      if (row.state === "focus") assert.ok(await tab.evaluate(el => el === document.activeElement));
      if (row.title) assert.equal(await title.inputValue(), row.title);
      assert.equal(await dialog.count(), Number(row.actions.includes("Add task")), row.id);
      await capture();
    } finally {
      pending.resolve();
      if (row.state === "offline") await page.context().setOffline(false);
      await page.unrouteAll({ behavior: "wait" });
    }
  }
  assert.deepEqual(compared, new Set(cases.map(row => row.id)));
  assert.deepEqual(changed, [], "Workspace captures changed across loads");
});

test("L2-091 AC3 imports only matching pinned preview pairs for the reviewed fixture", async t => {
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { createHash } = await import("node:crypto");
  const { importPair } = await import("../tools/native-cases.mjs");
  const dir = mkdtempSync(join(tmpdir(), "native-preview-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const digest = createHash("sha256").update("approved").digest("hex");
  const pin = { preview: "mobile", fixtureSha256: "fixture", referenceSha256: digest };
  const read = () => importPair(dir, dir, "fixture", pin);
  writeFileSync(join(dir, "design-mobile-a.png"), "approved");
  assert.equal(read(), undefined);
  const b = join(dir, "design-mobile-b.png");
  writeFileSync(b, "approved");
  assert.equal(read(), digest);
  assert.equal(readFileSync(join(dir, "references", digest + ".png"), "utf8"), "approved");
  assert.equal(importPair(dir, dir, "changed", pin), undefined);
  writeFileSync(b, "different");
  assert.equal(read(), undefined);
  writeFileSync(join(dir, "design-mobile-a.png"), "different");
  assert.equal(read(), undefined);
});
