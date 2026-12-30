import { Entry } from "@napi-rs/keyring";
import { createHash, randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import {
  appendFileSync,
  existsSync,
  renameSync,
  statSync,
  rmSync,
  realpathSync,
} from "node:fs";
import { backups, databaseFile, snapshot } from "./backup.js";
import { store } from "./store.js";

export function preferences(db) {
  const item = db.prepare("SELECT body FROM settings WHERE id=1").get();
  return item
    ? JSON.parse(item.body)
    : {
        name: "Quinntyne",
        scheduled: false,
        watch: false,
        theme: "Automatic",
        review: true,
        private: true,
      };
}
function credential(db, name) {
  const file = databaseFile(db);
  if (!file) throw Error("Persistent workspace required");
  return new Entry(
    "Quinntyne Life OS " + createHash("sha256").update(file).digest("hex"),
    name,
  );
}
export function settings(db, method, path, data, send, res) {
  if (path === "/api/preferences") {
    if (method === "GET") return send(preferences(db));
    if (
      method === "POST" &&
      typeof data?.name === "string" &&
      data.name.trim() &&
      data.name.length <= 100 &&
      ["Automatic", "Light", "Dark"].includes(data.theme) &&
      ["scheduled", "watch", "private", "review"].every(
        (k) => typeof data[k] === "boolean",
      )
    ) {
      const { name, theme, scheduled, watch, review } = data;
      db.prepare("INSERT OR REPLACE INTO settings VALUES (1,?)").run(
        JSON.stringify({
          name,
          theme,
          scheduled,
          watch,
          review,
          private: data.private,
        }),
      );
      return send({ saved: true });
    }
  }
  const key = path.match(/^\/api\/credential\/(Providers|Channels)$/)?.[1];
  if (key) {
    if (method === "GET")
      return send({
        configured: !!databaseFile(db) && !!credential(db, key).getPassword(),
      });
    if (
      method === "POST" &&
      typeof data?.secret === "string" &&
      data.secret.trim() &&
      data.secret.length <= 1024
    ) {
      credential(db, key).setPassword(data.secret);
      return send({ configured: true });
    }
  }
  return res.writeHead(400).end();
}
export function health(db) {
  const roots = db.prepare("SELECT path FROM roots WHERE approved=1").all();
  const available = roots.every((r) => {
    try {
      return realpathSync.native(r.path) === r.path;
    } catch {
      return false;
    }
  });
  const backup = backups(db)[0];
  const jobs = store(db, "jobs").all();
  const checked = new Date().toISOString();
  const services = {
    "Private host": "Ready",
    "Local database": db.prepare("SELECT 1").get() ? "Ready" : "Unavailable",
    "Tutti worker": "Disconnected",
    "Static renderer": "Idle",
    "Mail channel": "External sending disabled · Off",
    "Trusted folders": available ? "Healthy" : "Degraded",
    "Work queue": jobs.some((j) => j.status === "failed")
      ? "Degraded"
      : "Healthy",
    "Bot provider": "Local reference search",
    "Backup freshness":
      backup && Date.now() - Number(backup.slice(0, 13)) < 86400000
        ? "Healthy"
        : "Degraded",
  };
  const checks = Object.fromEntries(
    Object.entries(services).map(([name, value]) => [
      name,
      {
        checked,
        status: ["Disconnected", "Unavailable"].includes(value)
          ? "unavailable"
          : value === "Degraded"
            ? "degraded"
            : "healthy",
      },
    ]),
  );
  return { checked, services, checks };
}
export function maintain(db) {
  if (!databaseFile(db)) return;
  const config = preferences(db);
  if (config.scheduled) {
    const last = backups(db)[0];
    if (!last || Date.now() - Number(last.slice(0, 13)) >= 86400000)
      snapshot(db);
  }
  if (config.watch) health(db);
}
export function diagnostic(file, subsystem, outcome, duration) {
  if (!file) return;
  if (!["web", "api"].includes(subsystem)) subsystem = "service";
  if (outcome !== "ok") outcome = "error";
  const base = join(dirname(file), "service.log");
  const line =
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: outcome === "ok" ? "info" : "warn",
      subsystem,
      correlation_id: randomUUID(),
      event: "request",
      duration_ms: Math.round(duration),
      outcome,
    }) + "\n";
  if (
    existsSync(base) &&
    statSync(base).size + Buffer.byteLength(line) > 10000000
  ) {
    if (existsSync(base + ".4")) rmSync(base + ".4");
    for (let i = 3; i >= 0; i--) {
      const from = i ? base + "." + i : base;
      if (existsSync(from)) renameSync(from, base + "." + (i + 1));
    }
  }
  appendFileSync(base, line);
}
