// Acceptance Test
// Traces to: L2-006
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("routines and upcoming events follow the selected member", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    for (const name of ["Alex", "Jordan", "Sam"])
      await request("members", "POST", { name });
    await request("events", "POST", {
      title: "Family skating",
      day: "2099-01-01",
      time: "12:00",
      kind: "personal",
      member: 1,
    });
  });
  await p.goto("/member");
  await p.getByText(/Family skating/).waitFor();
  await p.getByText("New routine").click();
  const save = p.getByText("Save", { exact: true });
  await save.click();
  await p.getByText("Enter a value for routine.").waitFor();
  await p.getByLabel("Routine", { exact: true }).fill("Walk");
  await save.click();
  await p.getByText("Routine added").waitFor();
  const walk = p.getByRole("checkbox", { name: "Walk" });
  await Promise.all([
    p.waitForResponse((r) => r.request().method() === "PATCH"),
    walk.check(),
  ]);
  for (const name of ["Jordan", "Sam", "Alex"]) {
    await p.getByRole("link", { name }).click();
    await p
      .getByText(name === "Alex" ? /Family skating/ : /No shared events/)
      .waitFor();
    assert.equal(await walk.count(), name === "Alex" ? 1 : 0);
  }
  assert.ok(await walk.isChecked());
});
