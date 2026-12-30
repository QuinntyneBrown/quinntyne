// Acceptance Test
// Traces to: L2-064, L2-065, L2-066, L2-067
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { browser } from "./browser.js";
import { pages } from "../frontend/pages.js";

test("workspace accessibility and 200% equivalent text spacing", async (t) => {
  const p = await browser(t);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.setViewportSize({ width: 640, height: 720 });
  await p.addInitScript({
    content: readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
  });
  const errors = new Set();
  for (const route of pages) {
    await p.goto("/" + route);
    await p.getByText("Open menu").click();
    await p.keyboard.press("Escape");
    await p.keyboard.press("Control+k");
    await p
      .getByRole("searchbox", { name: "Find pages and records" })
      .waitFor();
    await p.keyboard.press("Escape");
    const results = await p.evaluate(async () => {
      const sheet = document.styleSheets[0];
      sheet.insertRule(
        "* { line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important }",
        sheet.cssRules.length,
      );
      const audit = await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        problems: audit.violations.map((v) => v.id + " " + v.nodes[0].target),
      };
    });
    if (results.overflow) errors.add(route + " overflow");
    results.problems.forEach((v) => errors.add(v));
  }
  assert.deepEqual([...errors], []);
});
