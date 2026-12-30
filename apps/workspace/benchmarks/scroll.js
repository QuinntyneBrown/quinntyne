import { browser } from "../tests/browser.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
let cleanup;
const p = await browser({ after: (fn) => (cleanup = fn) });
try {
  const client = await p.context().newCDPSession(p);
  const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
  const thumb = readFileSync(
    "apps/workspace/docs/mocks/assets/1500648767791-00dcc994a43e.jpg",
  );
  await p.route("**/api/photo/*/thumb", (r) =>
    r.fulfill({ contentType: "image/jpeg", body: thumb }),
  );
  await p.route("**/api/activity", (r) =>
    r.fulfill({
      json: rows(50000, (id) => ({
        id,
        operation: "Event " + id,
        at: "2026-12-20",
        digest: "a".repeat(64),
      })),
    }),
  );
  await p.route("**/api/photos", (r) =>
    r.fulfill({
      json: rows(10000, (id) => ({
        id,
        name: "Frame " + id,
        collection: "Test",
        batch: 1,
        description: "Sample",
      })),
    }),
  );
  const results = [];
  for (const page of ["activity", "collection"]) {
    await p.goto("/" + page);
    await p.getByText("Next page").waitFor();
    const times = await p.evaluate(async () => {
      const scroll = document.scrollingElement;
      if (!crossOriginIsolated)
        throw Error("High-resolution frame timestamps unavailable");
      const delta = [];
      let last;
      for (let i = 0; i < 125; i++) {
        const time = await new Promise(requestAnimationFrame);
        if (i > 4) delta.push(time - last);
        last = time;
        scroll.scrollTop = ((scroll.scrollHeight - innerHeight) * i) / 124;
      }
      if (scroll.scrollTop === 0) throw Error("No scroll");
      return delta.sort((a, b) => a - b);
    });
    const { usedSize } = await client.send("Runtime.getHeapUsage");
    const p95 = +times[113].toFixed(1);
    console.log({ page, p95, usedSize });
    results.push(usedSize <= 512e6 && p95 <= 16.7);
  }
  assert.ok(results.every(Boolean));
} finally {
  await cleanup();
}
