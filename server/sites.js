import { registerOutput, verifyOutput } from "./output.js";
import { templates, render, filename } from "../frontend/publish.js";
import { assignment } from "./studio.js";
import { zipSync, strToU8 } from "fflate";
import { readFileSync } from "node:fs";

export function initSites(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS sites (
 id INTEGER PRIMARY KEY, host TEXT NOT NULL UNIQUE, template TEXT NOT NULL, pages TEXT NOT NULL, revision INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS builds (
 id INTEGER PRIMARY KEY, site INTEGER REFERENCES sites(id), version TEXT NOT NULL, pages TEXT NOT NULL, archive BLOB NOT NULL)`);
}
const decode = (r) => ({ ...r, pages: JSON.parse(r.pages) });
function permitted(db, pages, res) {
  const ids = new Set(pages.flatMap((page) => page.frames));
  if (!ids.size) return true;
  for (const { id } of db.prepare("SELECT id FROM assignments").all()) {
    const right = assignment(db, id).rights?.["Public portfolio"];
    for (const frame of right?.frames || []) ids.delete(frame);
  }
  if (!ids.size) return true;
  res
    .writeHead(403, { "Content-Type": "application/json" })
    .end(JSON.stringify({ unverified: [...ids] }));
  return false;
}
export function sites(db, method, path, data, send, res) {
  const reject = (code = 400) => res.writeHead(code).end();
  if (path === "/api/sites" && method === "GET")
    return send(
      db.prepare("SELECT * FROM sites ORDER BY id DESC").all().map(decode),
    );
  if (path.startsWith("/api/export/") && method === "GET") {
    const build = db
      .prepare("SELECT * FROM builds WHERE id=?")
      .get(path.split("/").at(-1));
    if (!build) return reject(403);
    if (!permitted(db, JSON.parse(build.pages), res)) return;
    verifyOutput(db, "build", build.id, build.archive);
    return res
      .writeHead(200, {
        "Content-Type": "application/zip",
        "Content-Disposition":
          'attachment; filename="site-' + build.version + '.zip"',
      })
      .end(build.archive);
  }
  if (path === "/api/sites" && method === "POST") {
    const { host, template } = data || {};
    if (
      !Object.hasOwn(templates, template) ||
      typeof host !== "string" ||
      host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host)
    )
      return reject();
    const pages = templates[template].map((name) => ({
      name,
      title: name,
      copy: "",
      frames: [],
    }));
    const row = db
      .prepare(
        "INSERT OR IGNORE INTO sites(host,template,pages) VALUES (?,?,?) RETURNING id",
      )
      .get(host.toLowerCase(), template, JSON.stringify(pages));
    return row ? send(row) : reject(409);
  }
  const match = path.match(
    /^\/api\/sites\/(\d+)\/(edit|build|history|restore)$/,
  );
  if (!match) return reject(404);
  const [, id, command] = match;
  const record = db.prepare("SELECT * FROM sites WHERE id=?").get(id);
  if (!record) return reject(404);
  if (command === "history" && method === "GET")
    return send(
      db
        .prepare("SELECT id,version FROM builds WHERE site=? ORDER BY id DESC")
        .all(id),
    );
  if (method !== "POST" || data?.revision !== record.revision)
    return reject(409);
  const site = decode(record);
  if (command === "edit") {
    const { index, title, copy, frames } = data;
    if (
      !Number.isInteger(index) ||
      !site.pages[index] ||
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 300 ||
      typeof copy !== "string" ||
      copy.length > 100000 ||
      !Array.isArray(frames) ||
      frames.length > 100 ||
      !frames.every(
        (f) =>
          Number.isInteger(f) &&
          db.prepare("SELECT id FROM photos WHERE id=?").get(f),
      )
    )
      return reject();
    Object.assign(site.pages[index], { title: title.trim(), copy, frames });
  } else if (command === "build") {
    if (data.review !== true || data.permissions !== true) return reject(403);
    if (!permitted(db, site.pages, res)) return;
    const files = {
      "site.css": readFileSync(
        new URL("../frontend/published.css", import.meta.url),
      ),
    };
    let size = 0;
    site.pages.forEach((page, i) => {
      files[filename(i)] = strToU8(render(site, i));
      for (const f of page.frames) {
        const name = "frame-" + f + ".jpg";
        if (files[name]) continue;
        files[name] = db
          .prepare("SELECT preview FROM photos WHERE id=?")
          .get(f).preview;
        size += files[name].length;
        if (size > 96000000) throw Error("Split the release");
      }
    });
    const version =
      "r" +
      String(
        db.prepare("SELECT count(*)+1 AS n FROM builds WHERE site=?").get(id).n,
      ).padStart(3, "0");
    const archive = zipSync(files, { level: 0, mtime: new Date(2000, 0, 1) });
    const result = db
      .prepare(
        "INSERT INTO builds(site,version,pages,archive) VALUES (?,?,?,?)",
      )
      .run(id, version, record.pages, archive);
    registerOutput(db, "build", result.lastInsertRowid, archive);
    return send({ version });
  } else if (command === "restore" && data.confirm === true) {
    const prior = db
      .prepare("SELECT pages FROM builds WHERE id=? AND site=?")
      .get(data.build, id);
    if (!prior) return reject(404);
    site.pages = JSON.parse(prior.pages);
  } else return reject();
  return send(
    db
      .prepare(
        "UPDATE sites SET pages=?,revision=revision+1 WHERE id=? RETURNING revision",
      )
      .get(JSON.stringify(site.pages), id),
  );
}
