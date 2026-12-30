import { Entry } from "@napi-rs/keyring";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import {
  appendFileSync,
  existsSync,
  renameSync,
  statSync,
  rmSync,
  realpathSync,
} from "node:fs";
import { backups, storageDir, snapshot } from "./backup.js";
import { store } from "./store.js";

export async function preferences(db) {
  const item = await db.one("SELECT body FROM settings WHERE id = 1");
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
  const root = db.root || db;
  if (!root.persistent) throw Error("Persistent workspace required");
  const id = root.identity || root.storageDir;
  return new Entry(
    "Quinntyne Life OS " + createHash("sha256").update(id).digest("hex"),
    name,
  );
}

export async function settings(db, method, path, data, send, res) {
  if (path === "/api/preferences") {
    if (method === "GET") return send(await preferences(db));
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
      await db.query(
        "INSERT INTO settings(id, body) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET body = EXCLUDED.body",
        [
          JSON.stringify({
            name,
            theme,
            scheduled,
            watch,
            review,
            private: data.private,
          }),
        ],
      );
      return send({ saved: true });
    }
  }
  const key = path.match(/^\/api\/credential\/(Providers|Channels)$/)?.[1];
  if (key) {
    if (method === "GET")
      return send({
        configured:
          Boolean((db.root || db).persistent) &&
          !!credential(db, key).getPassword(),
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

export async function health(db) {
  const roots = await db.all("SELECT path FROM roots WHERE approved = 1");
  const available = roots.every((r) => {
    try {
      return realpathSync.native(r.path) === r.path;
    } catch {
      return false;
    }
  });
  const backup = backups(db)[0];
  const jobs = await store(db, "jobs").all();
  const checked = new Date().toISOString();
  const services = {
    "Private host": "Ready",
    "Local database": (await db.one("SELECT 1 AS ok"))
      ? "Ready"
      : "Unavailable",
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

export async function maintain(db) {
  if (!storageDir(db)) return;
  const config = await preferences(db);
  if (config.scheduled) {
    const last = backups(db)[0];
    if (!last || Date.now() - Number(last.slice(0, 13)) >= 86400000)
      await snapshot(db);
  }
  if (config.watch) await health(db);
}

export function diagnostic(dir, subsystem, outcome, duration) {
  if (!dir) return;
  if (!["web", "api"].includes(subsystem)) subsystem = "service";
  if (outcome !== "ok") outcome = "error";
  const base = join(dir, "service.log");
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
