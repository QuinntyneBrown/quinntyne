// Acceptance Test
// Traces to: L2-001
import { test } from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { pages } from "../frontend/pages.js";

test("feedback is dismissible on every route and actions open the related item", async (t) => {
  const p = await browser(t);
  for (const page of pages) {
    await p.goto("/" + page);
    await p.keyboard.press("t");
    assert.equal(await p.getByRole("status").count(), 1);
    await p.getByLabel("Dismiss").press("Enter");
    assert.equal(await p.getByRole("status").count(), 0);
  }
  await p.evaluate(async () => {
    const { notify } = await import("/feedback.js");
    notify("Saved", "success");
    notify("Check time", "warning");
    notify("Unavailable", "danger");
    notify(
      "Pending approval",
      "info",
      { label: "Review", href: "/review" },
      true,
    );
  });
  assert.equal(await p.locator(".toast").count(), 4);
  assert.equal(await p.getByRole("alert").count(), 2);
  await p.getByRole("link", { name: "Review", exact: true }).last().click();
  await p.waitForURL("**/review");
});
