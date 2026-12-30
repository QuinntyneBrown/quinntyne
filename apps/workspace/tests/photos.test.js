// Acceptance Test
// Traces to: L2-025, L2-026, L2-027, L2-063
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";
import { readFileSync } from "node:fs";
import { importPhotos } from "./photos.js";

test("import, curate, compare and save a non-destructive copy", async (t) => {
  const p = await browser(t);
  const rows = await importPhotos(p);
  const original = await p.request.get("/api/photo/" + rows[0].id + "/master");
  assert.deepEqual(
    await original.body(),
    readFileSync(
      "apps/workspace/docs/mocks/assets/1500648767791-00dcc994a43e.jpg",
    ),
  );
  await p.goto("/photography");
  await p.getByText("Picks", { exact: true }).click();
  await p.getByText("Clear filter").click();
  await p.getByText("Northern light", { exact: true }).click();
  await p.locator("main img").first().click();
  await p.getByText("Frame 1 of 2").waitFor();
  await p.keyboard.press("p");
  await p.getByText("Picked", { exact: true }).waitFor();
  await p.keyboard.press("ArrowRight");
  await p.getByText("Frame 2 of 2").waitFor();
  await p.getByText("Compare", { exact: true }).click();
  assert.equal(await p.locator("main img").count(), 2);
  await p.getByText("Keep copy").click();
  await p.getByText("Saved an edited copy for review").waitFor();
  await submit(p, "Edit description", { "Image description": "Golden light" });
  await p.getByText("Description saved").waitFor();
  await p.getByText("Back to collection").click();
  await p.getByText("Picks", { exact: true }).click();
  await p.locator("main input[type=checkbox]").first().check();
  await p.getByText("Prepare gallery").click();
  await p.getByText("Save draft").click();
  await p.getByText("Gallery draft saved").waitFor();
});
