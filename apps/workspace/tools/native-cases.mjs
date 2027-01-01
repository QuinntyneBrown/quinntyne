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
  for (const width of [1280, 1021, 1020, 851, 850, 768, 661, 660, 390]) {
    for (const theme of ["light", "dark"]) {
      add("today-populated", width, 900, theme, "/today");
    }
  }

  function desktop(name, state, actions, overrides = {}) {
    add("today-" + name, 1280, 900, "light", "/today", actions);
    Object.assign(cases.at(-1), { state }, overrides);
  }
  const hover = ["Hover Life records"];
  const focus = [...hover, "Move pointer", "Focus Life records"];
  const keyboard = [...focus, "Tab", "Shift+Tab"];
  const invalid = [...keyboard, "Add task", "Submit empty"];
  const save = [...invalid, "Save draft"];
  const draft = { title: "Synthetic task title", postStatus: 500 };
  desktop("tab-hover", "hover", hover);
  desktop("tab-focus", "focus", focus);
  desktop("keyboard-focus", "focus", keyboard);
  desktop("add-task-invalid", "validation", invalid);
  desktop("add-task-busy", "busy", save, { ...draft, hold: "POST" });
  desktop("add-task-failed", "error", save, draft);
  desktop("offline", "offline", [...save, "Disconnect"], draft);
  desktop("empty", "empty", [], {
    responses: { ...fixture.responses, tasks: [], events: [], photos: [], review: [] },
  });
  desktop("error", "error", [], { taskStatus: 500 });
  desktop("loading", "loading", [], { hold: "GET" });
  return cases;
}

export function importPair(output, previews, fixtureSha256, pin) {
  if (!previews || pin?.fixtureSha256 !== fixtureSha256) return;
  let first;
  for (const suffix of ["a", "b"]) {
    let bytes;
    try {
      bytes = readFileSync(join(previews, `design-${pin.preview}-${suffix}.png`));
    } catch (error) {
      if (["ENOENT", "EACCES", "EPERM", "ENOTDIR", "EISDIR"].includes(error.code)) return;
      throw error;
    }
    if (createHash("sha256").update(bytes).digest("hex") !== pin.referenceSha256) return;
    first ??= bytes;
  }
  const dir = join(output, "references");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, pin.referenceSha256 + ".png"), first);
  return pin.referenceSha256;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const fixture = JSON.parse(readFileSync(new URL("./today-populated.json", import.meta.url)));
  const [, , output, previews] = process.argv;
  const pins = JSON.parse(readFileSync(new URL("./native-previews.json", import.meta.url)));
  const dir = join(output, "fixtures");
  mkdirSync(dir, { recursive: true });
  const cases = nativeCases(fixture).map(row => {
    const bytes = JSON.stringify(row);
    const fixtureSha256 = createHash("sha256").update(bytes).digest("hex");
    writeFileSync(join(dir, fixtureSha256 + ".json"), bytes);
    const { id, route, viewport, theme, state, clock } = row;
    const referenceSha256 = importPair(output, previews, fixtureSha256, pins[id]);
    return { referenceSha256, id, route, viewport, theme, state, clock, fixture: id, fixtureSha256 };
  });
  console.log(JSON.stringify({ cases }, null, 2));
}
