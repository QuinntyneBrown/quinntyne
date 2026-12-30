// Acceptance Test
// Traces to: L2-031, L2-059
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { start } from "../server/host.js";
import { assignment, submit } from "./assignment.js";

test("acceptance gates booking, preparation and proofing", async (t) => {
  const p = await browser(t);
  await assignment(p);
  await p.goto("/shoot");
  const sheet = {
    Assignment: "Portrait",
    Date: "2027-03-10",
    "Time in Toronto": "14:15",
    Location: "East",
    Brief: "Headshots",
  };
  await submit(p, "Edit call sheet", sheet);
  await p.getByText("Call sheet saved").waitFor();
  assert.equal(await p.getByText("Confirm booking").count(), 0);
  await submit(p, "Add task", { Task: "Check lights" });
  await p.getByLabel("Check lights").check();
  await p.getByText("Preparation · 1/1").waitFor();
  await p.getByRole("link", { name: "Estimates", exact: true }).last().click();
  await submit(p, "New estimate", {
    "Photography fee · CAD": "500",
    "Editing & licence · CAD": "0",
    Terms: "Net 30",
  });
  await submit(p, "Record acceptance", {
    "Signed copy or confirmation reference": "A1",
  });
  await p.getByRole("link", { name: "Shoot", exact: true }).last().click();
  await submit(p, "Confirm booking", {});
  await p.getByText("Booking confirmed").waitFor();
  await p.getByText("Complete shoot").click();
  await p.getByText("Shoot moved to proofing").waitFor();
  await p.reload();
  await p.getByText(/Oak Studio · Proofing/).waitFor();
});

test("read-only service rejects edits", async (t) => {
  const host = await start(0, ":memory:", { readOnly: true });
  t.after(host.close);
  const origin = "http://127.0.0.1:" + host.port;
  const result = await fetch(origin + "/api/studio", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(result.status, 403);
});
