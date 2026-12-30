// Acceptance Test
// Traces to: L2-003
import test from "node:test";
import { browser } from "./browser.js";
import { importPhotos } from "./photos.js";

test("Today summarizes real records and recovers from empty data", async (t) => {
  const p = await browser(t);
  await p.getByText("No tasks yet.").waitFor();
  await p.getByText("Open calendar").waitFor();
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
});
