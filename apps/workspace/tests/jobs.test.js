// Acceptance Test
// Traces to: L2-016, L2-018, L2-019, L2-020, L2-059, L2-060
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";
import { open } from "../server/data.js";
import { store } from "../server/store.js";
import { tick } from "../server/jobs.js";

test("Toronto schedule dispatches once and respects paused bots", async () => {
  const db = await open(":memory:");
  try {
    const bot = await store(db, "bots").add({
      name: "Test",
      paused: false,
      Purpose: "Notes",
    });
    await store(db, "schedules").add({
      bot: bot.id,
      time: "09:30",
      repeat: "Daily",
      purpose: "Notes",
    });
    const when = new Date("2026-01-05T14:30:00Z");
    await tick(db, when);
    await tick(db, when);
    assert.equal((await store(db, "jobs").all()).length, 1);
    await store(db, "bots").save({
      id: bot.id,
      name: "Test",
      Purpose: "Notes",
      paused: true,
    });
    await tick(db, new Date("2026-01-06T14:30:00Z"));
    assert.equal((await store(db, "jobs").all()).length, 1);
  } finally {
    await db.close();
  }
});

test("pause schedule, run, cancel, retry and approve once", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("bots", "POST", {
      name: "Shutter",
      purpose: "Review frames",
    });
  });
  await p.goto("/automations");
  await submit(p, "New schedule", {
    "Purpose and instructions": "Publish photos",
    "Toronto time": "05:06",
  });
  await p.getByText("Pause", { exact: true }).click();
  await p.getByText("Resume", { exact: true }).click();
  await p.getByText("Run once").click();
  await p.getByText("Job queued").waitFor();
  await p.goto("/work-queue");
  await p.getByText("Cancel", { exact: true }).click();
  await p.getByText("Cancelled · No external effects confirmed").waitFor();
  await p.getByText("Queue again").click();
  await p.getByText("Job queued").waitFor();
  await p.getByText("Awaiting review").waitFor({ timeout: 12000 });
  await p.goto("/review");
  await p.getByText("Approve once").click();
  await p.keyboard.press("Escape");
  await p.getByText("Approve once").click();
  await p.getByText("Confirm approval").click();
  await p.getByText("Approved · Publish photos").waitFor();
});
