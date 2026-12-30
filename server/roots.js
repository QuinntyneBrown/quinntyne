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
export function stage(db, path) {
  const root = directory(path);
  return (
    db
      .prepare(
        "INSERT INTO roots(path) VALUES (?) ON CONFLICT(path) DO NOTHING RETURNING id",
      )
      .get(root) || db.prepare("SELECT id FROM roots WHERE path=?").get(root)
  );
}
export function approve(db, id) {
  const row = db.prepare("SELECT * FROM roots WHERE id=?").get(id);
  if (!row || directory(row.path) !== row.path) deny();
  return db
    .prepare("UPDATE roots SET approved=1 WHERE id=? RETURNING id")
    .get(id);
}
export function confine(db, path) {
  try {
    const absolute = safe(path);
    const roots = db.prepare("SELECT path FROM roots WHERE approved=1").all();
    for (const root of roots) {
      if (!within(root.path, absolute)) continue;
      const actual = canonical(absolute);
      if (within(root.path, actual)) return actual;
    }
    deny();
  } catch (error) {
    if (!db.isTransaction) log(db, "Folder access denied");
    throw error;
  }
}
