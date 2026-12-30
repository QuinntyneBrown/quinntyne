import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { confine, FolderDenied } from "./roots.js";

export async function localIssues(db, repo) {
  try {
    const root = await confine(db, repo.path);
    const directory = await confine(db, join(root, "docs", "issues"));
    const rows = [];
    for (const name of readdirSync(directory)) {
      if (!/^\d+[-_].+\.md$/i.test(name)) continue;
      const file = await confine(db, join(directory, name));
      const info = statSync(file);
      if (!info.isFile() || info.size > 1024 * 1024) continue;
      const body = readFileSync(file, "utf8");
      const title = body.match(/^#\s+(.+)/m)?.[1] || name;
      const state = /^\**status:\**\s*(closed|completed)/im.test(body)
        ? "closed"
        : "open";
      rows.push({ title, body, state });
    }
    return rows;
  } catch (error) {
    if (error instanceof FolderDenied) throw error;
    if (error.code === "ENOENT") return [];
    throw error;
  }
}
