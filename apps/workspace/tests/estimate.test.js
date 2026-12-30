// Acceptance Test
// Traces to: L2-033
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { assignment, submit } from "./assignment.js";

test("save CAD revisions, accept, record payment and reject overpayment", async (t) => {
  const p = await browser(t);
  await assignment(p);
  const external = [];
  p.on("request", (req) => {
    if (new URL(req.url()).hostname !== "127.0.0.1") external.push(req.url());
  });
  await p.goto("/estimates");
  for (const [label, amount] of [
    ["New estimate", "650.50"],
    ["Revise estimate", "700.50"],
  ]) {
    await submit(p, label, {
      "Photography fee · CAD": amount,
      "Editing & licence · CAD": "99.50",
      Terms: "30 days",
    });
    await p.getByText("Estimate saved").waitFor();
  }
  await p.getByText("Versions", { exact: true }).click();
  await p.getByText(/Version 1.*750.00/).waitFor();
  await submit(p, "Record acceptance", {
    "Signed copy or confirmation reference": "M-123",
  });
  await submit(p, "Record payment", {
    "Amount received in CAD": "200",
    "Receipt reference": "R1",
  });
  await p.reload();
  await p.getByText("Outstanding · $600.00").waitFor();
  await submit(p, "Record payment", {
    "Amount received in CAD": "600.01",
    "Receipt reference": "R2",
  });
  await p.getByText(/Could not save/).waitFor();
  assert.deepEqual(external, []);
});
