import { store } from "./store.js";
import { log } from "./audit.js";
import { randomUUID, createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { availableParallelism } from "node:os";
export const maxRunning = Math.max(1, Math.floor(availableParallelism() / 2));

export function checksum(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
export function verifyOutput(db, kind, id, archive) {
  const expected = db
    .prepare("SELECT hash FROM checksums WHERE kind=? AND id=?")
    .get(kind, id);
  if (!expected || expected.hash !== checksum(archive))
    throw Error("Archive verification failed");
}
export function registerOutput(db, kind, id, archive) {
  db.prepare("INSERT OR REPLACE INTO checksums VALUES (?,?,?)").run(
    kind,
    id,
    checksum(archive),
  );
  const table = kind === "build" ? "builds" : "packages";
  verifyOutput(
    db,
    kind,
    id,
    db.prepare("SELECT archive FROM " + table + " WHERE id=?").get(id).archive,
  );
}
// Serialize archive creation per workspace to bound image buffers. The queue stores no file contents.
const queues = new WeakMap();
export async function output(db, purpose, href, res, run) {
  const jobs = store(db, "jobs");
  const queue = queues.get(db) || [];
  queues.set(db, queue);
  const token = randomUUID();
  const { id } = jobs.add({
    purpose,
    href,
    token,
    created: Date.now(),
    status: "queued",
  });
  queue.push(token);
  function active() {
    const current = jobs.get(id);
    return current?.token === token &&
      ["queued", "running"].includes(current.status)
      ? current
      : null;
  }
  function transition(status) {
    const job = active();
    if (!job) return;
    jobs.save({ ...job, status });
    log(db, purpose + " " + status);
  }
  const check = () => {
    if (!active() || res.destroyed) throw Error("Interrupted output");
  };
  try {
    log(db, purpose + " queued");
    while (
      queue[0] !== token ||
      jobs.all().filter((j) => j.status === "running").length >= maxRunning
    ) {
      check();
      await wait(50);
    }
    check();
    transition("running");
    await run(check);
    transition(res.statusCode === 200 ? "completed" : "failed");
  } catch {
    transition(res.destroyed ? "cancelled" : "failed");
    if (!res.headersSent) res.writeHead(409).end();
  } finally {
    queue.splice(queue.indexOf(token), 1);
  }
}
