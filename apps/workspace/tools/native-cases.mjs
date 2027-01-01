import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function nativeCases(fixture) {
  const cases = [];
  function add(prefix, width, height, theme, route, actions = []) {
    cases.push({
      ...fixture, id: `${prefix}-${width}x${height}-${theme}`,
      viewport: { width, height, dpr: 1 }, route, theme, actions,
      state: actions.length ? "dialog-default" : "populated",
    });
  }
  for (const theme of ["light", "dark"]) {
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      add("today-native", width, height, theme, "/today");
      add("today-add-task-default", width, height, theme, "/today", ["Add task"]);
    }
    add("calendar-default", 1280, 900, theme, "/calendar");
  }
  add("today-native", 768, 1024, "light", "/today");
  for (const row of cases) {
    if (row.route === "/calendar") row.query = "?day=2026-12-29";
  }
  return cases;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const fixture = JSON.parse(readFileSync(new URL("./today-populated.json", import.meta.url)));
  const dir = join(process.argv[2], "fixtures");
  mkdirSync(dir, { recursive: true });
  const cases = nativeCases(fixture).map(row => {
    const bytes = JSON.stringify(row);
    const fixtureSha256 = createHash("sha256").update(bytes).digest("hex");
    writeFileSync(join(dir, fixtureSha256 + ".json"), bytes);
    const { id, route, viewport, theme, state, clock } = row;
    return { id, route, viewport, theme, state, clock, fixture: id, fixtureSha256 };
  });
  console.log(JSON.stringify({ cases }, null, 2));
}
