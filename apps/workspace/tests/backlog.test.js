// Acceptance Test
// Traces to: L2-001 through L2-039, L2-055 through L2-073
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

test("every workspace journey and requirement has a linked issue and design", () => {
  const appRoot = resolve("apps/workspace");
  const root = "apps/workspace/docs/issues/";
  const index = readFileSync(root + "README.md", "utf8");
  const ids = new Set();
  for (const file of readdirSync(root).filter((f) => /^\d{3}-/.test(f))) {
    assert.ok(index.includes("(" + file + ")"), file);
    const body = readFileSync(root + file, "utf8");
    assert.equal(body.match(/^\*\*Status:\*\*/gm)?.length, 1, file);
    for (const [, link] of body.matchAll(/\]\(([^)#]+)/g)) {
      if (/^https?:\/\//.test(link)) continue;
      const target = resolve(root, link);
      assert.ok(
        target === appRoot || target.startsWith(appRoot + sep),
        `Cross-app link in ${file}: ${link}`,
      );
      assert.ok(existsSync(target), `Missing link in ${file}: ${link}`);
    }
    if (!body.includes("**Type:** Slice")) continue;
    assert.match(body, /detailed-designs\//);
    for (const id of body.match(/L2-\d{3}|J\d{2}/g) || []) ids.add(id);
  }
  const requiredL2 = [
    ...Array.from({ length: 39 }, (_, i) => i + 1),
    ...Array.from({ length: 19 }, (_, i) => i + 55),
  ];
  for (const n of requiredL2)
    assert.ok(ids.has("L2-" + String(n).padStart(3, "0")), "L2-" + n);
  for (let n = 1; n <= 47; n++)
    assert.ok(ids.has("J" + String(n).padStart(2, "0")), "J" + n);
});
