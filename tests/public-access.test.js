// Acceptance Test
// Traces to: L2-047, L2-053, L2-054, L2-061, L2-077, L2-081, L2-085, L2-089
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { readdirSync } from "node:fs";
import { inquiry } from "../public-sites/portfolio/inquiry.js";

test("strict inquiry boundaries and percent encoding", () => {
  const form = {
    name: "N".repeat(70),
    reply: "a@example.org",
    session: "Portrait",
    notes: "?&bcc=abc\n<script>".padEnd(380, "x"),
  };
  const build = (values) =>
    inquiry({ ...form, ...values }, "artist@example.org");
  for (const invalid of [
    { name: " " },
    { name: "n".repeat(71) },
    { reply: "a@b.c\r\n" },
    { notes: " " },
    { notes: "x".repeat(381) },
    { session: "Unknown" },
  ])
    assert.ok(!build(invalid).href);
  const url = new URL(build({}).href);
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.ok(url.searchParams.get("body").includes(form.notes));
  assert.match(url.searchParams.get("body"), /Preferred date: Flexible/);
});
test("public pages pass automated WCAG A and AA checks", async (t) => {
  const b = await chromium.launch();
  t.after(() => b.close());
  const p = await b.newPage();
  const violations = new Set();
  for (const site of [
    "personal",
    "portfolio",
    "coaching",
    "marketplace",
    "spin",
    "events",
  ])
    for (const screen of readdirSync("dist/" + site).filter(
      (n) => n.endsWith(".html") && n !== "index.html",
    )) {
      await p.goto(pathToFileURL("dist/" + site + "/" + screen).href);
      await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      for (const colorScheme of ["light", "dark"]) {
        await p.emulateMedia({ colorScheme });
        const result = await p.evaluate(async () =>
          (
            await axe.run({
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
              },
            })
          ).violations.map(
            (v) =>
              v.id +
              " " +
              v.nodes[0].target +
              " " +
              v.nodes[0].failureSummary.slice(0, 120),
          ),
        );
        for (const error of result)
          violations.add(site + " " + colorScheme + " " + screen + " " + error);
      }
    }
  assert.equal([...violations].join("\n"), "");
});
