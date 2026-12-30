// Acceptance Test
// Traces to: L2-004, L2-003
import { test } from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("select each day, validate and persist calendar events with handoffs", async (t) => {
  const p = await browser(t);
  await p.goto("/calendar");
  const days = p.locator(".week button");
  assert.equal(await days.count(), 7);
  for (let i = 0; i < 7; i++) {
    await days.nth(i).click();
    assert.equal(await days.nth(i).getAttribute("aria-pressed"), "true");
  }
  for (const [kind, route] of [
    ["Meeting", "meeting-room"],
    ["Shoot", "shoot"],
  ]) {
    await p.getByText("New event").click();
    const submit = p.getByText("Save event");
    await submit.click();
    await p.getByText("Enter a value for event.").waitFor();
    await p.getByLabel("Event", { exact: true }).fill("Monday " + kind);
    await submit.click();
    await p.getByText("Enter a valid time.").waitFor();
    await p.getByLabel("Time", { exact: true }).fill("09:30");
    await p.getByLabel("Type", { exact: true }).selectOption({ label: kind });
    await submit.click();
    await p.getByText("Event saved").waitFor();
    await p.reload();
    await p
      .locator("main a")
      .filter({ hasText: "Monday " + kind })
      .click();
    await p.waitForURL("**/" + route + "?event=*");
    await p.goBack();
  }
  assert.equal(await p.locator(".agenda a").count(), 2);
  await days.first().click();
  await p.getByText("No events scheduled.").waitFor();
});

test("the weekly date strip keeps seven stacked date labels in one row", async (t) => {
  const p = await browser(t);
  await p.goto("/calendar?day=2026-12-29");
  const days = p.locator(".week button");
  assert.equal(await days.count(), 7);
  for (const width of [1280, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    const rows = await days.evaluateAll((buttons) => buttons.map((button) => {
      const [weekday, date] = button.children;
      return {
        top: button.getBoundingClientRect().top,
        label: weekday?.textContent,
        date: date?.textContent,
        labelTop: weekday?.getBoundingClientRect().top,
        dateTop: date?.getBoundingClientRect().top,
      };
    }));
    assert.deepEqual(rows.map((row) => row.date), ["28", "29", "30", "31", "1", "2", "3"]);
    assert.equal(new Set(rows.map((row) => row.top)).size, 1);
    assert.ok(rows.every((row) => row.label && row.labelTop < row.dateTop));
  }
  await p.getByRole("button", { name: "Tue 29 December 2026" }).focus();
  assert.equal(await p.locator(".week [aria-pressed=true]").textContent(), "Tue 29");
  await p.getByRole("button", { name: "Wed 30 December 2026" }).click();
  assert.match(p.url(), /day=2026-12-30$/);
});
