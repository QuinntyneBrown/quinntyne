// Acceptance Test
// Traces to: L2-069, L2-070
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { browser } from "./browser.js";
import { open } from "../server/data.js";
import { store } from "../server/store.js";
import { output } from "../server/output.js";
import { makePackage } from "../server/studio.js";
import { protect } from "../server/private.js";
import { preparePhotos, photos } from "../server/photos.js";
import { tick, work, maxRunning } from "../server/jobs.js";
test("critical public scripts and styles fit the transfer budget", () => {
  for (const site of ["personal", "portfolio"]) {
    const bytes = ["js", "css"].reduce(
      (n, type) =>
        n + gzipSync(readFileSync("dist/" + site + "/site." + type)).length,
      0,
    );
    console.log(site, bytes);
    assert.ok(bytes <= 150000);
  }
});
test("bound active work and cancel queued or running jobs", (t) => {
  const db = open(":memory:");
  t.after(() => db.close());
  const bot = store(db, "bots").add({ name: "Demo" }).id;
  const jobs = store(db, "jobs");
  for (let i = 0; i < 100; i++)
    jobs.add({ bot, purpose: "Review", created: 0, status: "queued" });
  tick(db);
  const running = jobs.all().filter((r) => r.status === "running");
  assert.equal(running.length, Math.min(100, maxRunning));
  const start = performance.now();
  work(db, "POST", "/api/jobs/" + running[0].id + "/cancel", {}, () => {});
  assert.equal(jobs.get(running[0].id).status, "cancelled");
  assert.ok(performance.now() - start < 2000);
});
test("cancel an active proof while archive requests are queued", async (t) => {
  const db = open(":memory:");
  t.after(() => db.close());
  const source = readFileSync(
    "docs/mocks/assets/1500648767791-00dcc994a43e.jpg",
  );
  const data = await preparePhotos({
    collection: "Proofs",
    files: [{ name: "Photo", bytes: source.toString("base64") }],
  });
  photos(db, "POST", "/api/photos", data, () => {});
  const row = {
    collection: "Proofs",
    proofs: [1],
    rights: { "Private proofs": { frames: [1] } },
  };
  db.prepare("INSERT INTO assignments(body) VALUES (?)").run(
    protect(db, "studio", JSON.stringify(row)),
  );
  const jobs = store(db, "jobs");
  const response = () => ({
    statusCode: 200,
    writeHead(n) {
      this.statusCode = n;
      return this;
    },
    end() {},
  });
  const first = output(
    db,
    "Prepare private proofs",
    "/delivery",
    response(),
    async (check) => {
      await makePackage(db, 1, check);
      throw Error("Cancellation check missed");
    },
  );
  const id = jobs.all()[0].id;
  assert.equal(jobs.get(id).status, "running");
  let active = 0,
    peak = 0;
  const pending = Array.from({ length: 99 }, () =>
    output(db, "Build static site", "/release", response(), async (check) => {
      check();
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      active--;
    }),
  );
  const start = performance.now();
  work(db, "POST", "/api/jobs/" + id + "/cancel", {}, () => {});
  await first;
  assert.ok(performance.now() - start < 2000);
  assert.equal(jobs.get(id).status, "cancelled");
  assert.equal(db.prepare("SELECT count(*) n FROM packages").get().n, 0);
  await Promise.all(pending);
  assert.equal(peak, 1);
  assert.equal(jobs.all().filter((j) => j.status === "completed").length, 99);
});
test("paginate large collections and measure local filter latency and heap", async (t) => {
  const p = await browser(t);
  const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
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
  await p.goto("/activity");
  await p.getByText("1–50 of 50000").waitFor();
  await p.getByText("Next page").click();
  await p.getByText("Event 51", { exact: true }).waitFor();
  assert.equal(await p.locator("main time").count(), 50);
  const times = await p.getByLabel("Filter activity").evaluate((input) => {
    const samples = [];
    for (let i = 0; i < 100; i++) {
      const start = performance.now();
      input.value = String(i);
      input.dispatchEvent(new Event("input"));
      document.body.getBoundingClientRect();
      samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b);
  });
  console.log("Filter p95/p99 ms", times[94], times[98]);
  assert.ok(times[94] <= 150 && times[98] <= 300);
  await p.route("**/api/photos", (r) =>
    r.fulfill({
      json: rows(10000, (id) => ({
        id,
        name: "Image " + id,
        collection: "Test",
        batch: 1,
        description: "Test image",
      })),
    }),
  );
  await p.route("**/api/photo/*/thumb", (r) => r.fulfill({ status: 204 }));
  await p.goto("/collection?collection=Test");
  await p.getByText("1–50 of 10000").waitFor();
  await p.getByText("Next page").click();
  assert.equal(await p.locator("main img").count(), 50);
  assert.ok(
    (await p.locator("main img").first().getAttribute("src")).endsWith(
      "/51/thumb",
    ),
  );
  const client = await p.context().newCDPSession(p);
  const { usedSize } = await client.send("Runtime.getHeapUsage");
  console.log("Heap bytes", usedSize);
  assert.ok(usedSize < 512e6);
});
test("offline sidebar renders all route shells without waiting for data", async (t) => {
  const p = await browser(t);
  await p.context().setOffline(true);
  await p.getByText("Offline · Saved copy").waitFor();
  const times = await p.evaluate(() => {
    const samples = [];
    for (const link of document.querySelectorAll("nav a")) {
      const start = performance.now();
      link.click();
      if (!document.querySelector("#content").innerText.includes("Reconnect"))
        throw Error(link.href);
      samples.push(performance.now() - start);
    }
    return samples.sort((a, b) => a - b);
  });
  assert.equal(times.length, 39);
  console.log("Offline shell p95 ms", times[37]);
  assert.ok(times[37] <= 100);
});
