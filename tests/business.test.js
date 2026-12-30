// Acceptance Test
// Traces to: L2-008
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { assignment } from "./assignment.js";

test("engagements remain usable while studio recovers", async (t) => {
  const p = await browser(t);
  await assignment(p);
  await p.route("**/api/studio", (r) => r.abort(), { times: 1 });
  await p.goto("/business");
  await p.getByText("New engagement").click();
  const save = p.getByText("Save", { exact: true });
  await save.click();
  await p.getByText("Enter a value for name.").waitFor();
  await p.getByLabel("Name", { exact: true }).fill("Architecture review");
  await save.click();
  await p.getByText("Architecture review").waitFor();
  await p.getByText("Retry").click();
  await p.getByText("1 assignment").waitFor();
  for (const target of ["studio", "estimates", "meeting-room"]) {
    await p.locator('main a[href="/' + target + '"]').click();
    assert.equal(new URL(p.url()).pathname, "/" + target);
    await p.goBack();
  }
  await p.getByText("Architecture review").waitFor();
});
