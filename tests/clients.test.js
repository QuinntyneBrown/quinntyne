// Acceptance Test
// Traces to: L2-032, L2-060
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { assignment, submit } from "./assignment.js";

test("update contacts, recover filtered results and queue correspondence locally", async (t) => {
  const p = await browser(t);
  await p.goto("/clients");
  await p.getByText("Open Studio").waitFor();
  await assignment(p);
  await p.reload();
  await p.getByLabel("Find client").fill("No such client");
  await p.getByText("Clear filter").click();
  await submit(p, "Edit contact", {
    "Contact name": "Mira James",
    Notes: "Studio lead",
  });
  await p.getByText("Contact updated").waitFor();
  await p.getByText("Draft email").click();
  await p.getByLabel("Subject").fill("Booking");
  await p.getByLabel("Message").fill("Can we confirm?");
  await p.getByText("Save draft").click();
  await p.getByText("Draft saved locally").waitFor();
  await p.getByText("Queue for review").click();
  await p.getByText("Queued for review · Nothing sent").waitFor();
  await p.reload();
  await p
    .getByText(/Mira James/)
    .first()
    .waitFor();
  await p.getByText("Outbox", { exact: true }).click();
  await p.getByText(/Booking/).waitFor();
  assert.equal(await p.getByText("Queue for review").count(), 0);
  await p.getByText("View decisions").click();
  await p.getByText("Can we confirm?").waitFor();
  await p.getByText("Approve once").click();
  await p.getByText("Confirm approval").click();
  await p.getByText("Approved · Booking").waitFor();
  await p.goto("/clients");
  await p.getByText("Outbox", { exact: true }).click();
  await p.getByText(/approved · Nothing sent/).waitFor();
});
