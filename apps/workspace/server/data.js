import { output } from "./output.js";
import { DatabaseSync } from "node:sqlite";
import { forgetKey, protect, reveal } from "./private.js";
import { initializeAudit, activity, log } from "./audit.js";
import { studio, makePackage, download } from "./studio.js";
import { stage, approve, FolderDenied, confine } from "./roots.js";
import { statSync } from "node:fs";
import { metadata } from "./github.js";
import { localIssues } from "./issues.js";
import { library, stream } from "./library.js";
import { initSites, sites } from "./sites.js";
import { initStore, store } from "./store.js";
import {
  cleanStaging,
  databaseFile,
  backups,
  snapshot,
  restore,
} from "./backup.js";
import { health, settings } from "./settings.js";
import { bots } from "./bots.js";
import { work } from "./jobs.js";
import { meetings } from "./meetings.js";
import {
  initPhotos,
  preparePhotos,
  photoBytes,
  editPhoto,
  photos,
} from "./photos.js";

export function open(file) {
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS protection (id INTEGER PRIMARY KEY CHECK(id=1), wrapped BLOB NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS packages (id INTEGER PRIMARY KEY, archive BLOB NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS checksums (kind TEXT, id INTEGER, hash TEXT NOT NULL, PRIMARY KEY(kind,id))",
  );
  initPhotos(db);
  initSites(db);
  initStore(db);
  db.exec(
    "CREATE TABLE IF NOT EXISTS library (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, body BLOB NOT NULL, revision INTEGER DEFAULT 0)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS repositories (id INTEGER PRIMARY KEY, name TEXT, path TEXT, visibility TEXT, url TEXT, starred INTEGER DEFAULT 0)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS roots (id INTEGER PRIMARY KEY, path TEXT UNIQUE, approved INTEGER DEFAULT 0)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS engagements (id INTEGER PRIMARY KEY, name BLOB NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS assignments (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL DEFAULT 0, body BLOB NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS life (id INTEGER PRIMARY KEY, area TEXT NOT NULL, entry BLOB NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY, name TEXT NOT NULL)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS routines (id INTEGER PRIMARY KEY, member INTEGER NOT NULL REFERENCES members(id), title TEXT NOT NULL, completed TEXT)",
  );
  db.exec(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, day TEXT NOT NULL, time TEXT NOT NULL, kind TEXT NOT NULL
  )`);
  if (
    !db
      .prepare("PRAGMA table_info(events)")
      .all()
      .some((c) => c.name === "member")
  )
    db.exec(
      "ALTER TABLE events ADD COLUMN member INTEGER REFERENCES members(id)",
    );
  db.exec(
    "CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0)",
  );
  initializeAudit(db);
  cleanStaging(db);
  const jobs = store(db, "jobs");
  for (const job of jobs
    .all()
    .filter(
      (j) => j.status === "running" || (j.token && j.status === "queued"),
    )) {
    jobs.save({
      ...job,
      status: "failed",
      result: "Interrupted. Queue again to retry.",
    });
    log(db, "Interrupted job recovered");
  }
  return db;
}

async function read(req) {
  if (req.headers["content-type"] !== "application/json") return null;
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > (req.url === "/api/photos" ? 48 * 1024 * 1024 : 512000))
      return null;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return null;
  }
}
export async function api(req, res, db, path) {
  if (/^\/api\/package\/\d+$/.test(path) && req.method === "GET")
    return download(db, path.split("/").at(-1), res);
  const frame = path.match(
    /^\/api\/photo\/(\d+)\/(master|preview|edited|thumb)$/,
  );
  if (frame && req.method === "GET") return photoBytes(db, frame, res);
  if (/^\/api\/play\/\d+$/.test(path) && req.method === "GET")
    return stream(db, path.split("/").at(-1), req, res);
  const send = (value) =>
    res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(value));
  if (req.method === "GET" && path === "/api/health") return send(health(db));
  if (req.method === "GET" && path === "/api/backups") return send(backups(db));
  if (req.method === "POST" && path === "/api/backups")
    return send({ id: snapshot(db) });
  if (req.method === "POST" && path === "/api/restore") {
    const body = await read(req);
    if (body?.confirm !== true) return res.writeHead(400).end();
    restore(db, body.id);
    return send({ restored: true });
  }
  const remote = path.match(/^\/api\/github\/(\d+)\/(pulls|issues|commits)$/);
  if (remote && req.method === "GET") {
    if (req.headers["x-owner-request"] !== "load")
      return res.writeHead(403).end();
    const row = db
      .prepare("SELECT url FROM repositories WHERE id=?")
      .get(remote[1]);
    if (!row?.url) return res.writeHead(404).end();
    try {
      return send(await metadata(row.url, remote[2]));
    } catch {
      return res.writeHead(503).end();
    }
  }
  if (req.method === "GET") return dispatch(req, res, db, path, null, send);
  let body = await read(req);
  if (/^\/api\/studio\/\d+\/prepare$/.test(path) && req.method === "POST") {
    const id = path.split("/")[3];
    return output(
      db,
      "Prepare private proofs",
      "/delivery?id=" + id,
      res,
      async (check) => {
        const result = await makePackage(db, id, check);
        check();
        if (body?.revision !== result.revision) return res.writeHead(409).end();
        commit(req, res, db, path, result, send);
      },
    );
  }
  if (/^\/api\/sites\/\d+\/build$/.test(path) && req.method === "POST") {
    return output(
      db,
      "Build static site",
      "/release?id=" + path.split("/")[3],
      res,
      (check) => {
        check();
        commit(req, res, db, path, body, send);
      },
    );
  }
  if (path === "/api/photos" && req.method === "POST") {
    try {
      body = await preparePhotos(body);
    } catch {
      return res.writeHead(400).end();
    }
  }
  if (
    /^\/api\/photos\/\d+$/.test(path) &&
    req.method === "PATCH" &&
    body?.edit === true
  )
    body = await editPhoto(db, path.split("/").at(-1));
  return commit(req, res, db, path, body, send);
}
function commit(req, res, db, path, body, send) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = dispatch(req, res, db, path, body, (value) => ({ value }));
    if (res.headersSent) {
      db.exec("ROLLBACK");
      if (databaseFile(db)) forgetKey(db);
      return;
    }
    const parts = path.split("/");
    const command = parts[2] === "studio" && parts[4] ? " " + parts[4] : "";
    log(db, req.method + " " + parts[2] + command);
    db.exec("COMMIT");
    return send(result.value);
  } catch (error) {
    if (db.isTransaction) {
      db.exec("ROLLBACK");
      if (databaseFile(db)) forgetKey(db);
    }
    if (error instanceof FolderDenied) {
      log(db, "Folder access denied");
      return res.writeHead(403).end();
    }
    throw error;
  }
}
function dispatch(req, res, db, path, body, send) {
  if (path === "/api/preferences" || path.startsWith("/api/credential/"))
    return settings(db, req.method, path, body, send, res);
  if (path.startsWith("/api/meetings"))
    return meetings(db, req.method, path, body, send, res);
  if (/^\/api\/(schedules|jobs|review)(\/|$)/.test(path))
    return work(db, req.method, path, body, send, res);
  if (path.startsWith("/api/bots"))
    return bots(db, req.method, path, body, send, res);
  if (path.startsWith("/api/sites") || path.startsWith("/api/export/"))
    return sites(db, req.method, path, body, send, res);
  if (path.startsWith("/api/photos") || path === "/api/gallery")
    return photos(db, req.method, path, body, send, res);
  if (/^\/api\/(documents|videos)/.test(path))
    return library(db, req.method, path, body, send, res);
  if (/^\/api\/issues\/\d+$/.test(path) && req.method === "GET") {
    const row = db
      .prepare("SELECT path FROM repositories WHERE id=?")
      .get(path.split("/").at(-1));
    if (!row) return res.writeHead(404).end();
    return send(localIssues(db, row));
  }
  if (path === "/api/repositories" && req.method === "GET")
    return send(
      db.prepare("SELECT * FROM repositories ORDER BY id DESC").all(),
    );
  if (path === "/api/repositories" && req.method === "POST") {
    const { name, visibility, url } = body || {};
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 300 ||
      !["Private", "Public", "Local only"].includes(visibility) ||
      (visibility !== "Local only" &&
        (typeof url !== "string" ||
          !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(url)))
    )
      return res.writeHead(400).end();
    const folder = confine(db, body.path);
    if (!statSync(folder).isDirectory()) return res.writeHead(400).end();
    return send(
      db
        .prepare(
          "INSERT INTO repositories(name,path,visibility,url) VALUES (?,?,?,?) RETURNING id",
        )
        .get(
          name.trim(),
          folder,
          visibility,
          visibility === "Local only" ? null : url,
        ),
    );
  }
  if (/^\/api\/repositories\/\d+$/.test(path) && req.method === "PATCH") {
    const id = path.split("/").at(-1);
    if (!db.prepare("SELECT id FROM repositories WHERE id=?").get(id))
      return res.writeHead(404).end();
    if (typeof body?.starred === "boolean")
      return send(
        db
          .prepare("UPDATE repositories SET starred=? WHERE id=? RETURNING id")
          .get(+body.starred, id),
      );
    const folder = confine(db, body?.path);
    if (!statSync(folder).isDirectory()) return res.writeHead(400).end();
    return send(
      db
        .prepare("UPDATE repositories SET path=? WHERE id=? RETURNING id")
        .get(folder, id),
    );
  }
  if (path === "/api/roots" && req.method === "GET")
    return send(db.prepare("SELECT * FROM roots").all());
  if (path === "/api/roots" && req.method === "POST")
    return send(stage(db, body?.path));
  if (/^\/api\/roots\/\d+$/.test(path) && req.method === "POST")
    return send(approve(db, path.split("/").at(-1)));
  if (path === "/api/activity" && req.method === "GET")
    return send(activity(db));
  if (path.startsWith("/api/studio"))
    return studio(db, req.method, path, body, send, res);
  if (path === "/api/tasks" && req.method === "GET")
    return send(db.prepare("SELECT * FROM tasks ORDER BY id DESC").all());
  if (path === "/api/events" && req.method === "GET")
    return send(db.prepare("SELECT * FROM events ORDER BY day,time,id").all());
  if (path === "/api/members" && req.method === "GET")
    return send(db.prepare("SELECT * FROM members ORDER BY id").all());
  if (path === "/api/engagements") {
    if (req.method === "GET")
      return send(
        db
          .prepare("SELECT * FROM engagements ORDER BY id DESC")
          .all()
          .map((row) => ({
            id: row.id,
            name: reveal(db, "engagement", row.name),
          })),
      );
    const name = body?.name;
    if (
      req.method !== "POST" ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 300
    )
      return res.writeHead(400).end();
    return send(
      db
        .prepare("INSERT INTO engagements(name) VALUES (?) RETURNING id")
        .get(protect(db, "engagement", name.trim())),
    );
  }
  const life = path.match(
    /^\/api\/life\/(Health|Nutrition|Shopping|Finance|Outings|Consulting|People)(?:\/(\d+))?$/,
  );
  if (life) {
    const [, area, id] = life;
    if (!id && req.method === "GET")
      return send(
        db
          .prepare("SELECT * FROM life WHERE area=? ORDER BY id DESC")
          .all(area)
          .map((row) => ({ id: row.id, entry: reveal(db, area, row.entry) })),
      );
    const entry = body?.entry;
    if (typeof entry !== "string" || !entry.trim() || entry.length > 4000)
      return res.writeHead(400).end();
    const data = protect(db, area, entry.trim());
    if (!id && req.method === "POST")
      return send(
        db
          .prepare("INSERT INTO life(area,entry) VALUES (?,?) RETURNING id")
          .get(area, data),
      );
    if (id && req.method === "PATCH") {
      const row = db
        .prepare("UPDATE life SET entry=? WHERE area=? AND id=? RETURNING id")
        .get(data, area, id);
      if (row) return send(row);
    }
    return res.writeHead(404).end();
  }
  const match = path.match(/^\/api\/members\/(\d+)\/routines(?:\/(\d+))?$/);
  if (match) {
    const [, member, id] = match;
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Toronto",
    }).format(new Date());
    if (!db.prepare("SELECT id FROM members WHERE id=?").get(member))
      return res.writeHead(404).end();
    if (req.method === "GET" && !id)
      return send(
        db
          .prepare(
            "SELECT id,title,completed IS ? AS done FROM routines WHERE member=?",
          )
          .all(today, member),
      );
    const input = body;
    if (
      req.method === "POST" &&
      !id &&
      typeof input?.title === "string" &&
      input.title.trim() &&
      input.title.length <= 300
    )
      return send(
        db
          .prepare(
            "INSERT INTO routines (title,member) VALUES (?,?) RETURNING id",
          )
          .get(input.title.trim(), member),
      );
    if (req.method === "PATCH" && id && typeof input?.done === "boolean") {
      const row = db
        .prepare(
          "UPDATE routines SET completed=? WHERE member=? AND id=? RETURNING id",
        )
        .get(input.done ? today : null, member, id);
      if (row) return send(row);
    }
    return res.writeHead(400).end();
  }
  const data = body;
  if (path === "/api/members" && req.method === "POST") {
    if (
      typeof data?.name !== "string" ||
      !data.name.trim() ||
      data.name.length > 300
    )
      return res.writeHead(400).end();
    return send(
      db
        .prepare("INSERT INTO members(name) VALUES (?) RETURNING *")
        .get(data.name.trim()),
    );
  }
  if (path === "/api/events" && req.method === "POST") {
    const { title, day, time, kind } = data || {};
    const date = new Date(day + "T12:00:00Z");
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 300 ||
      !Number.isFinite(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== day ||
      typeof time !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      !["personal", "meeting-room", "shoot"].includes(kind)
    )
      return res.writeHead(400).end();
    if (
      data.member &&
      !db.prepare("SELECT id FROM members WHERE id=?").get(data.member)
    )
      return res.writeHead(400).end();
    return send(
      db
        .prepare(
          "INSERT INTO events(title,day,time,kind,member) VALUES (?,?,?,?,?) RETURNING *",
        )
        .get(title.trim(), day, time, kind, data.member || null),
    );
  }
  if (path === "/api/tasks" && req.method === "POST") {
    const title = typeof data?.title === "string" && data.title.trim();
    if (!title || title.length > 300) return res.writeHead(400).end();
    return send(
      db.prepare("INSERT INTO tasks(title) VALUES (?) RETURNING *").get(title),
    );
  }
  if (/^\/api\/tasks\/\d+$/.test(path) && req.method === "PATCH") {
    if (typeof data?.done !== "boolean") return res.writeHead(400).end();
    const row = db
      .prepare("UPDATE tasks SET done=? WHERE id=? RETURNING *")
      .get(+data.done, path.split("/").at(-1));
    if (row) return send(row);
  }
  res.writeHead(404).end();
}
