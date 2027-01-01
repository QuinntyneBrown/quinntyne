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
    const calendarUrl = p.url();
    await p
      .locator("main a")
      .filter({ hasText: "Monday " + kind })
      .click();
    await p.waitForURL("**/" + route + "?event=*");
    // History navigation can finish before the asynchronous agenda read.
    await p.route("**/api/events", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      await route.continue();
    }, { times: 1 });
    await p.goBack();
    await p.waitForURL(calendarUrl);
    await p.locator(".agenda a").filter({ hasText: "Monday " + kind }).waitFor();
  }
  assert.equal(await p.locator(".agenda a").count(), 2);
  const dayHeading = p.locator(".agenda").locator("..").getByRole("heading", { level: 2 });
  const selectedDate = await p.getByLabel("Selected day").inputValue();
  const weekday = new Date(selectedDate + "T12:00:00Z").toLocaleDateString("en-CA", {
    weekday: "long",
    timeZone: "UTC",
  });
  assert.equal(await dayHeading.textContent(), weekday);
  const meeting = p.locator(".agenda a").filter({ hasText: "Monday Meeting" });
  assert.equal(await meeting.locator("time").textContent(), "09:30");
  assert.equal(await meeting.locator("small").textContent(), "Meeting room");
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 900 });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      const time = await meeting.locator("time").boundingBox();
      const description = await meeting.locator("strong").boundingBox();
      assert.ok(time.x + time.width < description.x, `${width}px, ${colorScheme}`);
    }
  }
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

test("Calendar presents the event action with the page heading", async (t) => {
  const p = await browser(t);
  await p.goto("/calendar?day=2026-12-29");
  const heading = p.getByRole("heading", { name: "Calendar", level: 1 });
  const add = p.getByRole("button", { name: "New event" });
  const date = p.getByLabel("Selected day");
  for (const width of [1280, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    const [title, action, picker] = await Promise.all(
      [heading, add, date].map((control) => control.boundingBox()),
    );
    assert.ok(action.y + action.height <= picker.y, `action precedes the date picker at ${width}px`);
    if (width === 1280) {
      assert.ok(action.x > title.x + title.width);
      assert.ok(action.y < title.y + title.height);
    }
  }
  await add.focus();
  await p.keyboard.press("Enter");
  const dialog = p.getByRole("dialog", { name: "Schedule an event" });
  await dialog.waitFor();
  assert.ok(await dialog.getByLabel("Event", { exact: true }).evaluate(
    (input) => input === document.activeElement,
  ));
  await p.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await add.evaluate((button) => button === document.activeElement));
});
