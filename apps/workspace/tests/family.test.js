// Acceptance Test
// Traces to: L2-005
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("create, validate and visit household profiles", async (t) => {
  const p = await browser(t);
  await p.goto("/family");
  for (const name of ["Alex", "Jordan", "Sam", "A".repeat(180)]) {
    await p.getByText("New family member", { exact: true }).first().click();
    const save = p.getByText("Save", { exact: true });
    await save.click();
    await p.getByText("Enter a value for name.").waitFor();
    await p.getByLabel("Name", { exact: true }).fill(name);
    await save.click();
    await p.getByRole("link", { name, exact: true }).click();
    await p.getByRole("heading", { name, exact: true }).waitFor();
    await p.getByText("All members").click();
  }
  for (const width of [320, 576, 768, 992, 1200]) {
    await p.setViewportSize({ width, height: 760 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.reload();
  await p.getByText("4 members").waitFor();
});
