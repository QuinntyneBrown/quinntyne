// Acceptance Test
// Traces to: L2-013
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

test("filter local issues, view details and promote to Today", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "life-issues-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const docs = join(dir, "docs", "issues");
  mkdirSync(docs, { recursive: true });
  writeFileSync(
    join(docs, "001-start.md"),
    "# 001 — Start here\n**Status:** Open",
  );
  writeFileSync(
    join(docs, "002-end.md"),
    "# 002 — Done\n**Status:** Completed",
  );
  const p = await browser(t);
  await p.evaluate(async (path) => {
    const { request } = await import("/records.js");
    await request("roots", "POST", { path });
    await request("roots/1", "POST", {});
    await request("repositories", "POST", {
      name: "Sample",
      path,
      visibility: "Local only",
    });
  }, dir);
  await p.goto("/issues");
  await p.getByLabel("Status").selectOption("closed");
  await p.getByText("002 — Done", { exact: true }).waitFor();
  await p.getByLabel("Source").selectOption("GitHub");
  await p.getByText("Clear filters").click();
  await p.getByText("001 — Start here", { exact: true }).click();
  assert.equal(
    await p.getByRole("dialog").locator("input,textarea").count(),
    0,
  );
  await p.getByText("Add to my tasks").click();
  await p.getByText("Added to my tasks").waitFor();
  await p.goto("/today");
  await p.getByRole("checkbox", { name: "001 — Start here" }).waitFor();
});
