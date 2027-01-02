// Acceptance Test
// Traces to: L2-001, L2-065, L2-066
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("keyboard search, recovery, task and event deep links", async (t) => {
  const p = await browser(t);
  await p.clock.setFixedTime(new Date(2027, 0, 1, 12));
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("events", "POST", {
      title: "Print review",
      day: "2027-01-01",
      time: "09:00",
      kind: "personal",
    });
    await request("tasks", "POST", { title: "Print copies" });
  });
  await p.reload();
  await p.getByText("Print review", { exact: true }).waitFor();
  const trigger = p.getByRole("button", { name: "Search workspace" });
  await trigger.focus();
  await p.keyboard.press("Control+k");
  const dialog = p.getByRole("dialog", { name: "Search workspace" });
  const input = dialog.getByRole("searchbox");
  assert.ok(await input.evaluate((e) => e === document.activeElement));
  await input.fill("a".repeat(121));
  await p.getByText("Enter up to 120 characters.").waitFor();
  await input.fill("ZXZ_NO_SUCH_ITEM");
  await p.getByText("No matches").waitFor();
  await p.getByText("Clear search").click();
  assert.equal(await input.inputValue(), "");
  await p.keyboard.press("Escape");
  assert.ok(await trigger.evaluate((e) => e === document.activeElement));
  await p.keyboard.press("Meta+k");
  await input.fill("Print");
  await dialog.getByText("Print review", { exact: true }).click();
  await p.locator(".agenda :target").waitFor();
  await trigger.click();
  await input.fill("Print copies");
  await dialog.getByText("Print copies", { exact: true }).click();
  await p.locator(".task:target").waitFor();
  await p.getByRole("checkbox", { name: "Print copies" }).check();
});
