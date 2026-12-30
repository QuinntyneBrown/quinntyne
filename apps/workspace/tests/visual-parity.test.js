// Acceptance Test
// Traces to: L2-091
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = JSON.parse(readFileSync(new URL("../tools/visual-parity.json", import.meta.url)));
const [map, compare, repair, verify, audit] = workflow.cards;

test("external mapping requires both MCP calls and derives coverage per app", () => {
  assert.equal(workflow.externalOnly, true);
  assert.equal(workflow.localOnly, false);
  const repository = workflow.parameters.find(p => p.name === "repository");
  assert.match(repository.wizard.example, /^https:\/\/.*[a-f0-9]{40}/);
  for (const term of ["Magic Patterns MCP", "preview_design", "read_file", "list_files", "checkpoint.json", "frameId", "SHA-256", "fail closed"]) {
    assert.ok(map.prompt.includes(term), term);
  }
  assert.doesNotMatch(map.prompt, /\b\d+ (?:approved )?(?:frames|screens)\b|prior durable artifacts from job/i);
  assert.deepEqual([...new Set(workflow.cards.flatMap(c => [...c.prompt.matchAll(/{{(\w+)}}/g)].map(m => m[1])))].sort(),
    workflow.parameters.map(p => p.name).sort());
});

test("all stages consume pinned evidence and separate measurement from verification", () => {
  const edges = [[], [1], [1, 2], [1, 2, 3], [1, 2, 4]];
  assert.deepEqual(workflow.cards.map(c => c.id), [1, 2, 3, 4, 5]);
  workflow.cards.forEach((card, i) => {
    assert.deepEqual(card.after, edges[i]);
    assert.deepEqual(card.filesFrom ?? [], edges[i]);
    assert.equal(card.pushBranch, false);
    assert.match(card.prompt, /governingTarget/);
  });
  assert.match(compare.prompt, /differences are defects for step 3/i);
  assert.match(repair.prompt, /candidate\.patch/);
  assert.match(verify.prompt, /zero differing pixels.*all tests green/);
  assert.match(audit.prompt, /100% only for the complete verified matrix/);
});
