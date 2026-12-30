// Acceptance Test
// Traces to: L2-022, L2-023, L2-024
import test from "node:test";
import { browser } from "./browser.js";

test("two active participants are required, save meeting notes and promote", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    for (const name of ["One", "Two"])
      await request("bots", "POST", {
        name,
        purpose: "Review studio lighting",
      });
  });
  await p.goto("/meetings");
  await p.getByText("New meeting").click();
  await p.getByLabel("Series name").fill("Weekly planning");
  await p.getByLabel("Agenda").fill("Review studio lighting");
  await p.getByLabel("One", { exact: true }).check();
  await p.getByText("Save meeting").click();
  await p.getByText("Choose at least two active bots.").waitFor();
  await p.getByLabel("Two", { exact: true }).check();
  await p.getByText("Save meeting").click();
  await p.getByText("Open meeting room").click();
  await p.getByText("Start now").click();
  await p.getByLabel("Note").fill("Check lights");
  await p.getByText("Record note").click();
  await p.getByText("Note recorded").waitFor();
  await p.getByText("End and save minutes").click();
  await p.getByText("Minutes saved").waitFor();
  await p.getByText("Add to personal").click();
  await p.getByText("Added to personal").waitFor();
  await p.goto("/today");
  await p.getByRole("checkbox", { name: "Check lights" }).waitFor();
});
