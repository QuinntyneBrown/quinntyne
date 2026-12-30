import { registerOutput, verifyOutput } from "./output.js";
import { store } from "./store.js";
import { protect, reveal } from "./private.js";
import { zipSync } from "fflate";
import sharp from "sharp";

export async function assignment(db, id) {
  const numId = Number(id);
  if (!Number.isInteger(numId)) return undefined;
  const row = await db.one("SELECT * FROM assignments WHERE id = $1", [numId]);
  return (
    row && {
      ...JSON.parse(await reveal(db, "studio", row.body)),
      id: row.id,
      revision: row.revision,
    }
  );
}

export async function makePackage(db, id, check = () => {}) {
  const row = await assignment(db, id);
  if (!row?.rights?.["Private proofs"] || !row.proofs.length)
    throw Error("No permission");
  const files = {};
  let size = 0;
  for (const frame of row.proofs) {
    await check();
    const photo = await db.one(
      "SELECT preview FROM photos WHERE id = $1 AND collection = $2",
      [frame, row.collection],
    );
    const stamp = Buffer.from(
      '<svg width="500" height="120"><text x="12" y="80" font-family="sans-serif" font-size="54" fill="#ffffff" stroke="#151515" opacity=".74">PRIVATE PROOF</text></svg>',
    );
    files["proof-" + frame + ".jpg"] = await sharp(photo.preview)
      .resize(1200, 900, { fit: "contain" })
      .composite([{ input: stamp }])
      .jpeg()
      .toBuffer();
    size += files["proof-" + frame + ".jpg"].length;
    if (size > 96000000) throw Error("Split the package");
  }
  await check();
  return {
    revision: row.revision,
    archive: Buffer.from(zipSync(files, { level: 0 })),
  };
}

export async function download(db, id, res) {
  const row = await assignment(db, id);
  if (!row?.rights?.["Private proofs"] || !row.ready)
    return res.writeHead(403).end();
  const file = await db.one("SELECT archive FROM packages WHERE id = $1", [
    Number(id),
  ]);
  if (!file) return res.writeHead(404).end();
  await verifyOutput(db, "package", id, file.archive);
  return res
    .writeHead(200, {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="private-proofs.zip"',
    })
    .end(file.archive);
}

export function fields(data, names) {
  if (
    !names.every(
      (k) =>
        typeof data?.[k] === "string" &&
        data[k].trim() &&
        data[k].length <= 4000,
    )
  )
    return null;
  return Object.fromEntries(names.map((k) => [k, data[k].trim()]));
}

const email = (value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

function cents(value) {
  if (typeof value !== "string" || !/^\d{1,9}(\.\d{1,2})?$/.test(value))
    return NaN;
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

const commands = {
  async collection(row, data, db) {
    if (!fields(data, ["collection"])) return false;
    const ids = (
      await db.all("SELECT id FROM photos WHERE collection = $1", [
        data.collection,
      ])
    ).map((p) => p.id);
    if (!ids.length) return false;
    row.collection = data.collection;
    row.proofs = ids;
    row.rights = {};
    row.ready = false;
    return true;
  },
  consent(row, data) {
    if (
      !row.collection ||
      !fields(data, ["evidence"]) ||
      !["Private proofs", "Public portfolio", "Marketing email"].includes(
        data.scope,
      )
    )
      return false;
    const record = {
      scope: data.scope,
      evidence: data.evidence,
      at: new Date().toISOString(),
      frames: [...row.proofs],
    };
    row.rights[data.scope] = record;
    (row.history ??= []).push(record);
    return true;
  },
  revoke(row, data) {
    if (data.confirm !== true || !Object.hasOwn(row.rights || {}, data.scope))
      return false;
    delete row.rights[data.scope];
    row.history.push({
      scope: data.scope,
      evidence: "Revoked",
      at: new Date().toISOString(),
    });
    if (data.scope === "Private proofs") row.ready = false;
    return true;
  },
  remove(row, data) {
    if (!row.proofs?.includes(data.frame)) return false;
    row.proofs = row.proofs.filter((id) => id !== data.frame);
    row.ready = false;
    return true;
  },
  async prepare(row, data, db) {
    if (
      !row.rights?.["Private proofs"] ||
      !(data.archive instanceof Uint8Array)
    )
      return false;
    const archive = Buffer.from(data.archive);
    await db.query(
      "INSERT INTO packages(id, archive) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET archive = EXCLUDED.archive",
      [row.id, archive],
    );
    await registerOutput(db, "package", row.id, archive);
    row.ready = true;
    return true;
  },
  handoff(row, data) {
    if (
      !row.ready ||
      !row.rights?.["Private proofs"] ||
      !fields(data, ["reference"])
    )
      return false;
    (row.handoffs ??= []).push({
      reference: data.reference,
      at: new Date().toISOString(),
      frames: row.proofs,
    });
    return true;
  },
  contact(row, data) {
    const value = fields(data, ["client", "contact", "email", "notes"]);
    if (!value || !email(value.email)) return false;
    Object.assign(row, value);
    return true;
  },
  draft(row, data) {
    const draft = fields(data, ["to", "subject", "message"]);
    if (!draft || !email(draft.to)) return false;
    row.messages.push({ ...draft, queued: data.queue === true });
    return true;
  },
  queue(row, data) {
    if (
      !Number.isInteger(data.index) ||
      !row.messages[data.index] ||
      row.messages[data.index].queued
    )
      return false;
    row.messages[data.index].queued = true;
    return true;
  },
  sheet(row, data) {
    const values = fields(data, [
      "assignment",
      "date",
      "time",
      "location",
      "brief",
    ]);
    if (
      !values ||
      row.stage === "Proofing" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(values.time)
    )
      return false;
    const date = new Date(values.date + "T12:00:00Z");
    if (
      !Number.isFinite(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== values.date
    )
      return false;
    Object.assign(row, values);
    return true;
  },
  book(row, data) {
    if (
      !row.acceptance ||
      row.stage !== "Estimate" ||
      !commands.sheet(row, data)
    )
      return false;
    row.stage = "Booked";
    return true;
  },
  prep(row, data) {
    if (row.stage === "Proofing" || !fields(data, ["task"])) return false;
    row.tasks.push({ title: data.task, done: false });
    return true;
  },
  check(row, data) {
    if (
      row.stage === "Proofing" ||
      !Number.isInteger(data.index) ||
      !row.tasks[data.index] ||
      typeof data.done !== "boolean"
    )
      return false;
    row.tasks[data.index].done = data.done;
    return true;
  },
  complete(row) {
    if (row.stage !== "Booked") return false;
    row.stage = "Proofing";
    return true;
  },
  estimate(row, data) {
    const fee = cents(data.fee),
      editing = cents(data.editing);
    const total = fee + editing;
    if (row.acceptance || !(total > 0) || !fields(data, ["terms"]))
      return false;
    row.versions.push({ fee, editing, total, terms: data.terms.trim() });
    row.stage = "Estimate";
    return true;
  },
  accept(row, data) {
    if (row.acceptance || !row.versions.length || !fields(data, ["reference"]))
      return false;
    row.acceptance = data.reference.trim();
    return true;
  },
  payment(row, data) {
    const amount = cents(data.amount);
    if (!row.acceptance || !(amount > 0) || !fields(data, ["receipt"]))
      return false;
    const receipt = data.receipt.trim();
    const paid = row.payments.reduce((sum, p) => sum + p.amount, 0);
    if (
      paid + amount > row.versions.at(-1).total ||
      row.payments.some((p) => p.receipt === receipt)
    )
      return false;
    row.payments.push({ amount, receipt, recorded: new Date().toISOString() });
    return true;
  },
};

export async function studio(db, method, path, data, send, res) {
  const invalid = () => res.writeHead(400).end();
  const encode = async (row) => protect(db, "studio", JSON.stringify(row));
  const decode = async (row) => ({
    ...JSON.parse(await reveal(db, "studio", row.body)),
    id: row.id,
    revision: row.revision,
  });
  if (path === "/api/studio") {
    if (method === "GET") {
      const rows = await db.all("SELECT * FROM assignments ORDER BY id DESC");
      return send(await Promise.all(rows.map(decode)));
    }
    const client = fields(data, [
      "client",
      "contact",
      "email",
      "assignment",
      "brief",
    ]);
    if (method !== "POST" || !client || !email(client.email)) return invalid();
    const body = await encode({
      ...client,
      stage: "Enquiry",
      versions: [],
      payments: [],
      messages: [],
      tasks: [],
    });
    return send(
      await db.one(
        "INSERT INTO assignments(body) VALUES ($1) RETURNING id",
        [body],
      ),
    );
  }
  const match = path.match(/^\/api\/studio\/(\d+)\/([a-z-]+)$/);
  if (method !== "POST" || !match || !Object.hasOwn(commands, match[2]))
    return invalid();
  const record = await db.one("SELECT * FROM assignments WHERE id = $1", [
    Number(match[1]),
  ]);
  if (!record) return res.writeHead(404).end();
  if (data?.revision !== record.revision) return res.writeHead(409).end();
  const row = await decode(record);
  if (!(await commands[match[2]](row, data, db))) return invalid();
  if (match[2] === "queue" || (match[2] === "draft" && data.queue === true)) {
    const index = match[2] === "queue" ? data.index : row.messages.length - 1;
    const message = row.messages[index];
    await store(db, "review").add({
      assignment: row.id,
      index,
      title: message.subject,
      author: message.to,
      body: message.message,
      status: "pending",
    });
  }
  const result = await db.one(
    "UPDATE assignments SET body = $1, revision = revision + 1 WHERE id = $2 AND revision = $3 RETURNING revision",
    [await encode(row), row.id, record.revision],
  );
  return result ? send(result) : res.writeHead(409).end();
}
