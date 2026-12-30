// Acceptance Test
// Traces to: L2-001 through L2-073
import { readdirSync, readFileSync, existsSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

test("every journey and requirement has a linked issue and design", () => {
  const root = "docs/issues/";
  const index = readFileSync(root + "README.md", "utf8");
  const ids = new Set();
  for (const file of readdirSync(root).filter((f) => /^\d{3}-/.test(f))) {
    assert.ok(index.includes("(" + file + ")"), file);
    const body = readFileSync(root + file, "utf8");
    assert.equal(body.match(/^\*\*Status:\*\*/gm)?.length, 1, file);
    for (const [, path] of body.matchAll(/\]\(([^)#]+)/g))
      assert.ok(existsSync(root + path), path);
    if (!body.includes("**Type:** Slice")) continue;
    assert.match(body, /detailed-designs\//);
    for (const id of body.match(/L2-\d{3}|J\d{2}/g)) ids.add(id);
  }
  for (let n = 1; n <= 73; n++)
    assert.ok(ids.has("L2-" + String(n).padStart(3, "0")), String(n));
  for (let n = 1; n <= 59; n++)
    assert.ok(ids.has("J" + String(n).padStart(2, "0")), String(n));
});
