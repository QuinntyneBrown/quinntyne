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
  }
  const { checkReplay } = await import("../tools/check-replay.mjs");
  const row = {
    id: "today", route: "/today", state: "populated",
    viewport: { width: 1280, height: 900, dpr: 1 }, theme: "light",
    fixture: "tasks", clock: "2026-12-30T10:00:00Z",
    fixtureSha256: "a".repeat(64), referenceSha256: "b".repeat(64),
  };
  const report = checkReplay([row,
    { ...row, id: "fallback", status: "inventory-only", viewport: null, theme: null },
    { ...row, id: "missing", fixtureSha256: "bad", referenceSha256: null, clock: "today" },
    { ...row, id: "reference", status: "reference-only" },
  ]);
  assert.deepEqual(report.ready, ["today"]);
  assert.deepEqual(report.gaps.map(g => g.id), ["fallback", "missing", "reference"]);
  assert.ok(report.gaps[0].missing.includes("theme"));
  assert.ok(report.gaps[0].missing.includes("width"));
  assert.deepEqual(report.gaps[1].missing.sort(), ["clock", "fixtureSha256", "referenceSha256"]);
  assert.throws(() => checkReplay([row, row]), /duplicate/);
  assert.throws(() => checkReplay([]), /empty/);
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
  for (const card of workflow.cards) assert.match(card.prompt, /fixtures\/<digest>\.json/);
});
