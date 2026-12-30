// Acceptance Test
// Traces to: L2-030
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("capture a validated enquiry and recover from an empty stage", async (t) => {
  const p = await browser(t);
  await p.goto("/studio");
  await p.getByText("New enquiry").click();
  const save = p.getByText("Save", { exact: true });
  await save.click();
  await p.getByText("Enter a value for client or studio.").waitFor();
  for (const [field, value] of Object.entries({
    "Client or studio": "Oak Studio",
    Contact: "Mira",
    Email: "invalid",
    Assignment: "Portrait",
    Brief: "Team photos",
  }))
    await p.getByLabel(field, { exact: true }).fill(value);
  await save.click();
  assert.equal(await p.locator("dialog[open]").count(), 1);
  await p.getByLabel("Email", { exact: true }).fill("owner@example.org");
  await save.click();
  await p.getByText("Booked", { exact: true }).click();
  await p.getByText("No matches").waitFor();
  await p.getByText("Clear filter").click();
  await p.getByRole("link", { name: /Oak Studio/ }).click();
  await p.waitForURL("**/shoot?id=1");
});
