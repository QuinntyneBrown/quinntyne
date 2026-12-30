// Acceptance Test
// Traces to: L2-010, L2-062
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";
import { join } from "node:path";

test("attach approved local video and seek a chapter", async (t) => {
  const p = await browser(t);
  const root = join(process.cwd(), "apps", "workspace", "tests", "fixtures");
  await p.evaluate(async (path) => {
    const { request } = await import("/records.js");
    await request("roots", "POST", { path });
    await request("roots/1", "POST", {});
  }, root);
  await p.goto("/videos");
  await submit(p, "Add video", { Title: "Walkthrough" });
  await submit(p, "Attach video", {
    "Video path": join(root, "chapters.webm"),
  });
  await p.getByText("Next chapter").click();
  await p.getByText("Chapter 2 of 3").waitFor();
  assert.ok(await p.locator("video").evaluate((v) => v.currentTime >= 1.9));
  await p.getByText("Discuss in Chat").click();
  await p.getByText("Video · Walkthrough").waitFor();
});
