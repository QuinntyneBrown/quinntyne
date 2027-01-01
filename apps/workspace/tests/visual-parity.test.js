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
  const page = await browser(t);
  await page.clock.setFixedTime(new Date(fixture.clock));
  await page.route("**/api/*", route => {
    const key = new URL(route.request().url()).pathname.slice(5);
    return Object.hasOwn(fixture.responses, key)
      ? route.fulfill({ json: fixture.responses[key] })
      : route.fallback();
  });
  await page.route("**/api/photo/*/preview", route => route.fulfill({ body: photo, contentType: "image/jpeg" }));
  const { nativeCases } = await import("../tools/native-cases.mjs");
  const cases = nativeCases(fixture);
  assert.equal(new Set(cases.map(c => c.id)).size, 11);
  for (const row of cases) {
    const { width, height, dpr } = row.viewport;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: row.theme, reducedMotion: "reduce" });
    await page.mouse.move(...row.pointer);
    await page.goto(row.route + (row.query ?? ""), { waitUntil: "domcontentloaded" });
    if (row.route === "/calendar") assert.equal(new URL(page.url()).searchParams.get("day"), "2026-12-29");
    assert.equal(await page.evaluate(() => devicePixelRatio), dpr);
    await page.locator(".agenda a").nth(2).waitFor();
    const agenda = await page.locator(".agenda").innerText();
    for (const event of fixture.responses.events) assert.ok(agenda.includes(event.title), row.id);
    if (row.route === "/today") {
      await page.locator(".tasks input").nth(2).waitFor();
      await page.locator(".today-feature img").evaluate(img => img.decode());
    }
    for (const name of row.actions) await page.getByRole("button", { name, exact: true }).click();
    const dialog = page.locator("dialog[open]");
    assert.equal(await dialog.count(), row.id.includes("add-task") ? 1 : 0, row.id);
    if (row.state === "dialog-default") {
      assert.equal(await dialog.getByLabel("Task", { exact: true }).inputValue(), "");
    }
  }
  for (const width of [1280, 1021, 1020, 851, 850, 768, 661, 660, 390]) {
    for (const colorScheme of ["light", "dark"]) {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto("/today", { waitUntil: "domcontentloaded" });
      await page.locator(".today-feature img").evaluate(img => img.decode());
      await page.locator(".agenda > a").nth(2).waitFor();
      await page.locator(".tasks input").nth(2).waitFor();
      await page.locator(".today-approvals > a").nth(1).waitFor();
      await page.locator(".today-health a").waitFor();
      assert.match(await page.locator(".agenda").innerText(), /Family skating/);
      assert.equal(await page.locator(".tasks input").count(), 3);
      assert.equal(await page.locator(".today-approvals > a").count(), 2);
    }
  }
});
