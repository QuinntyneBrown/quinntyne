import { store } from "./store.js";
import { log } from "./audit.js";
import { randomUUID, createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { availableParallelism } from "node:os";

export const maxRunning = Math.max(1, Math.floor(availableParallelism() / 2));

export function checksum(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function verifyOutput(db, kind, id, archive) {
  const expected = await db.one(
    "SELECT hash FROM checksums WHERE kind = $1 AND id = $2",
    [kind, Number(id)],
  );
  if (!expected || expected.hash !== checksum(archive))
    throw Error("Archive verification failed");
}

export async function registerOutput(db, kind, id, archive) {
  const numId = Number(id);
  await db.query(
    "INSERT INTO checksums(kind, id, hash) VALUES ($1, $2, $3) ON CONFLICT (kind, id) DO UPDATE SET hash = EXCLUDED.hash",
    [kind, numId, checksum(archive)],
  );
  const table = kind === "build" ? "builds" : "packages";
  const row = await db.one(
    `SELECT archive FROM ${table} WHERE id = $1`,
    [numId],
  );
  await verifyOutput(db, kind, numId, row.archive);
}

// Serialize archive creation per workspace to bound image buffers. The queue stores no file contents.
const queues = new WeakMap();

export async function output(db, purpose, href, res, run) {
  const root = db.root || db;
  const jobs = store(db, "jobs");
  const queue = queues.get(root) || [];
  queues.set(root, queue);
  const token = randomUUID();
  const { id } = await jobs.add({
    purpose,
    href,
    token,
    created: Date.now(),
    status: "queued",
  });
  queue.push(token);

  async function active() {
    const current = await jobs.get(id);
    return current?.token === token &&
      ["queued", "running"].includes(current.status)
      ? current
      : null;
  }

  async function transition(status) {
    const job = await active();
    if (!job) return;
    await jobs.save({ ...job, status });
    await log(db, purpose + " " + status);
  }

  const check = async () => {
    if (!(await active()) || res.destroyed) throw Error("Interrupted output");
  };

  try {
    await log(db, purpose + " queued");
    while (
      queue[0] !== token ||
      (await jobs.all()).filter((j) => j.status === "running").length >=
        maxRunning
    ) {
      await check();
      await wait(50);
    }
    await check();
    await transition("running");
    await run(check);
    await transition(res.statusCode === 200 ? "completed" : "failed");
  } catch {
    await transition(res.destroyed ? "cancelled" : "failed");
    if (!res.headersSent) res.writeHead(409).end();
  } finally {
    const index = queue.indexOf(token);
    if (index !== -1) queue.splice(index, 1);
  }
}
