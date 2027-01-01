import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { lstatSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

function evidenceReader(root) {
  const verified = new Map();
  return (folder, digest, extension) => {
    const dir = join(root, folder);
    const file = join(dir, digest.toLowerCase() + extension);
    if (!verified.has(file)) {
      try {
        const matches = lstatSync(dir).isDirectory() && lstatSync(file).isFile() &&
          createHash("sha256").update(readFileSync(file)).digest("hex") === digest.toLowerCase();
        verified.set(file, matches);
      } catch (error) {
        if (!["ENOENT", "EACCES", "EPERM", "ENOTDIR"].includes(error.code)) throw error;
        verified.set(file, false);
      }
    }
    return verified.get(file);
  };
}

export function checkReplay(cases, root) {
  const verify = root && evidenceReader(root);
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
    if (verify && !missing.includes("fixtureSha256") &&
        !verify("fixtures", row.fixtureSha256, ".json")) missing.push("fixture file");
    if (verify && !missing.includes("referenceSha256") &&
        !verify("references", row.referenceSha256, ".png")) missing.push("reference file");
    if (missing.length) gaps.push({ id, missing });
    else ready.push(id);
  }
  return { ready, gaps };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const matrix = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const report = checkReplay(matrix.cases, dirname(process.argv[2]));
  console.log(JSON.stringify(report, null, 2));
  if (report.gaps.length) process.exitCode = 1;
}
