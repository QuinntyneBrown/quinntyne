import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function checkReplay(cases) {
  if (!Array.isArray(cases) || !cases.length) throw Error("empty or invalid cases");
  const seen = new Set();
  const ready = [];
  const gaps = [];
  for (const row of cases) {
    const id = row?.id;
    if (typeof id !== "string" || !id.trim()) throw Error("missing case ID");
    if (seen.has(id)) throw Error("duplicate case ID: " + id);
    seen.add(id);
    const missing = [];
    if (["inventory-only", "reference-only"].includes(row.status)) missing.push("app case");
    for (const key of ["route", "state", "fixture"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) missing.push(key);
    }
    if (!["light", "dark"].includes(row.theme)) missing.push("theme");
    for (const key of ["width", "height", "dpr"]) {
      const value = row.viewport?.[key];
      if (!Number.isFinite(value) || value <= 0 ||
          (key !== "dpr" && !Number.isInteger(value))) missing.push(key);
    }
    if (typeof row.clock !== "string" || !/T.*(Z|[+-]\d\d:\d\d)$/.test(row.clock) ||
        !Number.isFinite(Date.parse(row.clock))) missing.push("clock");
    for (const key of ["fixtureSha256", "referenceSha256"]) {
      if (typeof row[key] !== "string" || !/^[a-f0-9]{64}$/i.test(row[key])) missing.push(key);
    }
    if (missing.length) gaps.push({ id, missing });
    else ready.push(id);
  }
  return { ready, gaps };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const matrix = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const report = checkReplay(matrix.cases);
  console.log(JSON.stringify(report, null, 2));
  if (report.gaps.length) process.exitCode = 1;
}
