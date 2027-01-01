import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { lstatSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

async function inspectFile(dir, file, digest, kind) {
  const missing = kind + " file";
  let bytes;
  try {
    if (!lstatSync(dir).isDirectory() || !lstatSync(file).isFile()) return missing;
    bytes = readFileSync(file);
  } catch (error) {
    if (["ENOENT", "EACCES", "EPERM", "ENOTDIR"].includes(error.code)) return missing;
    throw error;
  }
  if (createHash("sha256").update(bytes).digest("hex") !== digest) return missing;
  if (kind === "fixture") {
    try {
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      return "valid fixture JSON";
    }
  } else {
    const invalid = "decodable reference PNG";
    if (!bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return invalid;
    try {
      await sharp(bytes, { failOn: "warning" }).stats();
    } catch {
      return invalid;
    }
  }
  return null;
}

function evidenceReader(root) {
  const verified = new Map();
  return async (kind, hash) => {
    const digest = hash.toLowerCase();
    const dir = join(root, kind + "s");
    const file = join(dir, digest + (kind === "fixture" ? ".json" : ".png"));
    if (!verified.has(file)) {
      verified.set(file, await inspectFile(dir, file, digest, kind));
    }
    return verified.get(file);
  };
}

export async function checkReplay(cases, root) {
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
    if (verify) {
      for (const kind of ["fixture", "reference"]) {
        const key = kind + "Sha256";
        if (missing.includes(key)) continue;
        const gap = await verify(kind, row[key]);
        if (gap) missing.push(gap);
      }
    }
    if (missing.length) gaps.push({ id, missing });
    else ready.push(id);
  }
  return { ready, gaps };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const matrix = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const report = await checkReplay(matrix.cases, dirname(process.argv[2]));
  console.log(JSON.stringify(report, null, 2));
  if (report.gaps.length) process.exitCode = 1;
}
