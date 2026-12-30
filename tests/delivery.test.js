// Acceptance Test
// Traces to: L2-028, L2-029, L2-060, L2-063
import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync } from "fflate";
import { browser } from "./browser.js";
import { assignment, submit } from "./assignment.js";
import { importPhotos } from "./photos.js";

test("private proof package requires active consent, confirmation and handoff evidence", async (t) => {
  const p = await browser(t);
  await importPhotos(p);
  await assignment(p);
  await p.goto("/delivery?id=1");
  await submit(p, "Choose a collection", {});
  await p.getByText("Collection linked · Verify rights again").waitFor();
  const download = () => p.request.get("/api/package/1");
  assert.equal((await download()).status(), 403);
  await p.goto("/rights?id=1");
  await submit(p, "Record permission", {
    "Agreement reference and date": "P-28, 2026-12-01",
  });
  await p.getByText("Permission recorded").waitFor();
  await p.getByText("Private delivery").click();
  await p.getByText("Remove proof").last().click();
  await p.getByText("Proof removed").waitFor();
  await p.getByText("Review package").click();
  await p.getByText("Prepare locally").click();
  await p.getByText("Local package ready").waitFor();
  const zip = await download();
  assert.deepEqual(Object.keys(unzipSync(await zip.body())), ["proof-1.jpg"]);
  await submit(p, "Record handoff", {
    "Protected transfer or handoff reference": "Transfer 1",
  });
  await p.getByText("Client handoff recorded").waitFor();
  await p.goto("/rights?id=1");
  await p.getByText("Revoke permission").click();
  assert.equal((await download()).status(), 200);
  await p.getByText("Confirm revocation").click();
  await p.getByText("Permission revoked").waitFor();
  assert.equal((await download()).status(), 403);
});
