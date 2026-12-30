import { realpathSync, statSync } from "node:fs";
import { resolve, parse, isAbsolute, relative, sep } from "node:path";
import { homedir } from "node:os";
import { log } from "./audit.js";

export class FolderDenied extends Error {}

function deny() {
  throw new FolderDenied("Folder access denied");
}

function within(base, target) {
  const path = relative(base, target);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(".." + sep);
}

function safe(path) {
  if (
    typeof path !== "string" ||
    !isAbsolute(path) ||
    path.includes("\0") ||
    path.split(/[\\/]/).includes("..")
  )
    deny();
  if (
    process.platform === "win32" &&
    (!/^[a-z]:[\\/]/i.test(path) || path.slice(2).includes(":"))
  )
    deny();
  const absolute = resolve(path);
  if (absolute === parse(absolute).root || within(absolute, homedir())) deny();
  if (
    absolute
      .split(/[\\/]/)
      .some((part) =>
        /^(\.ssh|\.aws|\.gnupg|\.azure|\.life-os|\.kube|keychains|credentials|protect|vault)$/i.test(
          part,
        ),
      )
  )
    deny();
  if (process.env.SystemRoot && within(process.env.SystemRoot, absolute))
    deny();
  return absolute;
}

function canonical(path) {
  const absolute = safe(path);
  try {
    return safe(realpathSync.native(absolute));
  } catch {
    deny();
  }
}

function directory(path) {
  const actual = canonical(path);
  if (!statSync(actual).isDirectory()) deny();
  return actual;
}

export async function stage(db, path) {
  const root = directory(path);
  return (
    (await db.one(
      "INSERT INTO roots(path) VALUES ($1) ON CONFLICT(path) DO NOTHING RETURNING id",
      [root],
    )) || (await db.one("SELECT id FROM roots WHERE path = $1", [root]))
  );
}

export async function approve(db, id) {
  const numId = Number(id);
  const row = await db.one("SELECT * FROM roots WHERE id = $1", [numId]);
  if (!row || directory(row.path) !== row.path) deny();
  return db.one("UPDATE roots SET approved = 1 WHERE id = $1 RETURNING id", [
    numId,
  ]);
}

export async function confine(db, path) {
  try {
    const absolute = safe(path);
    const actual = canonical(absolute);
    const roots = await db.all("SELECT path FROM roots WHERE approved = 1");
    for (const root of roots) {
      if (within(root.path, actual)) return actual;
    }
    deny();
  } catch (error) {
    if (!db.isTransaction) await log(db, "Folder access denied");
    throw error;
  }
}
