// Acceptance Test
// Traces to: L2-003
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { importPhotos } from "./photos.js";

test("Today summarizes real records and recovers from empty data", async (t) => {
  const p = await browser(t);
  await p.getByText("No tasks yet.").waitFor();
  await p.getByRole("link", { name: /Full week/ }).waitFor();
  await importPhotos(p);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    const day = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Toronto",
    });
    for (const [time, title] of [
      ["09:00", "Weekly planning"],
      ["11:30", "Studio walkthrough"],
      ["16:00", "Family skating"],
    ])
      await request("events", "POST", { day, time, title, kind: "personal" });
  });
  await p.goto("/today");
  await p.getByRole("heading", { name: /Quinntyne/ }).waitFor();
  await p.getByText("09:00 Weekly planning").waitFor();
  await p.getByText("11:30 Studio walkthrough").waitFor();
  await p.getByText("16:00 Family skating").waitFor();
  for (const target of ["review", "health", "collection"])
    await p
      .locator('main a[href^="/' + target + '"]')
      .first()
      .waitFor();
  const feature = p.locator(".today-feature");
  await feature.locator("img").waitFor();
  await feature.getByRole("link", { name: "Chat with Shutter" }).waitFor();
  await feature.getByText(/\d+ photographs?/).waitFor();
  const event = p.locator(".agenda > *").filter({ hasText: "Weekly planning" });
  assert.ok(await event.getByText("Personal", { exact: true }).isVisible());
  assert.equal((await event.boundingBox()).height, 69.71875);
  for (const width of [390, 660, 661, 768, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      await p.evaluate(theme => { document.documentElement.dataset.theme = theme; }, colorScheme);
      assert.equal(
        await feature.evaluate(element => getComputedStyle(element, "::before").backgroundImage),
        "linear-gradient(rgba(19, 27, 22, 0.27), rgba(0, 0, 0, 0) 30%, rgba(14, 17, 15, 0.85))",
        `Today collection cover at ${width}px in ${colorScheme}`,
      );
      const marker = await event.locator(".agenda__description").evaluate(element => {
        const style = getComputedStyle(element, "::before");
        return [style.width, style.height, style.left, style.top, style.boxShadow];
      });
      const ring = colorScheme === "light" ? "rgb(255, 255, 255) 0px 0px 0px 4px" : "none";
      assert.deepEqual(marker, ["9px", "9px", "-5px", "6px", ring],
        `Today agenda marker at ${width}px in ${colorScheme}`);
      const time = await event.locator("time").boundingBox();
      const rail = await event.locator(".agenda__description").boundingBox();
      assert.equal(rail.x - time.x - time.width, width <= 660 ? 10 : 14,
        `agenda gap at ${width}px in ${colorScheme}`);
    }
  }
  assert.equal(await feature.locator("img").evaluate((img) => getComputedStyle(img).position), "absolute");
  assert.equal(await p.getByRole("navigation", { name: "Personal" }).getByRole("link", { name: "Today" }).getAttribute("aria-current"), "page");
});

test("Today keeps the agenda and tasks together across layout breakpoints", async (t) => {
  const p = await browser(t);
  await p.getByText("No tasks yet.").waitFor();
  const card = (name) => p.locator("section").filter({
    has: p.getByRole("heading", { name }),
  });
  const cards = ["On the calendar", "My tasks", "Collection of the day", "Needs your attention"].map(card);
  for (const width of [1280, 1021, 1020, 768, 661, 660, 390]) {
    await p.setViewportSize({ width, height: 900 });
    const [schedule, list, feature, review] = await Promise.all(
      cards.map((panel) => panel.boundingBox()),
    );
    assert.equal(schedule.x, list.x, `agenda and tasks align at ${width}px`);
    assert.ok(list.y > schedule.y, `tasks follow the agenda at ${width}px`);
    assert.equal(feature.x, review.x, `collection and approvals align at ${width}px`);
    // L2-003 AC1. Tablet padding ends at the desktop layout breakpoint.
    if (width > 660 && width <= 1020) {
      const padding = await p.locator("main").evaluate(el => {
        const style = getComputedStyle(el);
        return [style.paddingTop, style.paddingLeft, style.paddingRight];
      });
      assert.deepEqual(padding, ["28px", "22px", "22px"], `Today insets at ${width}px`);
    }
    for (const panel of [cards[0], cards[1], cards[3]]) {
      assert.equal(await panel.evaluate(el => getComputedStyle(el).padding),
        width <= 1020 ? "16px" : "22px", `planning card padding at ${width}px`);
    }
    if (width > 660) {
      assert.equal(feature.y, schedule.y, `columns start together at ${width}px`);
      assert.ok(schedule.width > feature.width, `agenda has the wider column at ${width}px`);
    } else {
      assert.equal(feature.x, schedule.x, `all cards share a column at ${width}px`);
      assert.ok(feature.y > list.y, `collection follows tasks at ${width}px`);
      assert.equal(list.y - schedule.y - schedule.height, 18);
      assert.equal(feature.y - list.y - list.height, 16);
      assert.equal(review.y - feature.y - feature.height, 18);
      const health = await p.locator(".today-health").boundingBox();
      assert.equal(health.y - review.y - review.height, 18);
      assert.equal(await p.locator("main").evaluate(el => getComputedStyle(el).paddingBottom), "60px");
    }
  }
});

test("Today aligns task controls with the card content", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("tasks", "POST", { title: "Confirm the studio booking" });
  });
  await p.reload();
  const task = p.getByRole("checkbox", { name: "Confirm the studio booking" });
  await task.waitFor();
  for (const [width, gap] of [[1280, 14], [661, 14], [660, 10], [390, 10]]) {
    await p.setViewportSize({ width, height: 900 });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      const geometry = await task.evaluate((input) => {
        const row = input.closest("label");
        const heading = row.closest("section").querySelector(".page-header");
        const range = document.createRange();
        range.selectNode(row.lastChild);
        const checkbox = input.getBoundingClientRect();
        return {
          inset: checkbox.left - row.getBoundingClientRect().left,
          width: checkbox.width,
          height: checkbox.height,
          gap: range.getBoundingClientRect().left - checkbox.right,
          weight: getComputedStyle(row).fontWeight,
          headerGap: row.getBoundingClientRect().top - heading.getBoundingClientRect().bottom,
        };
      });
      assert.deepEqual(geometry, { inset: 0, width: 17, height: 17, gap, weight: "500", headerGap: 10 },
        `${width}px, ${colorScheme}`);
    }
  }
});

test("the Today date and greeting follow the active route", async (t) => {
  const p = await browser(t);
  const navigation = p.locator("aside");
  const date = p.locator("main .date");
  for (let visit = 0; visit < 2; visit++) {
    await p.getByRole("heading", { name: /Quinntyne/ }).waitFor();
    assert.equal(await date.count(), 1);
    await navigation.getByText("All pages", { exact: true }).click();
    await navigation.getByRole("link", { name: "Calendar", exact: true }).click();
    await p.getByRole("heading", { name: "Calendar", exact: true }).waitFor();
    assert.equal(await date.count(), 0);
    await navigation.getByRole("link", { name: "Today", exact: true }).click();
  }
});

test("Today keeps branded shortcuts and full navigation reachable at the rail breakpoint", async (t) => {
  const p = await browser(t);
  await p.setViewportSize({ width: 851, height: 900 });
  const shortcuts = p.getByRole("navigation", { name: "Workspace shortcuts" });
  assert.ok(await shortcuts.isVisible());
  await shortcuts.getByText("All pages", { exact: true }).click();
  assert.ok(await shortcuts.getByRole("link", { name: "Calendar", exact: true }).isVisible());
  await p.setViewportSize({ width: 850, height: 900 });
  assert.equal(await shortcuts.isVisible(), false);
  await p.getByRole("button", { name: "Open menu" }).click();
  const drawer = p.getByRole("dialog", { name: "Workspace menu" });
  assert.ok(await drawer.getByRole("link", { name: "Calendar", exact: true }).isVisible());
  await p.keyboard.press("Escape");
  assert.ok(await p.getByRole("link", { name: "Review approvals" }).isVisible());
  await p.getByRole("button", { name: "Search workspace" }).click();
  await p.getByRole("searchbox").waitFor();
});
