import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
} from "node:crypto";
import {
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  renameSync,
  rmSync,
  writeSync,
} from "node:fs";
import { join } from "node:path";
import {
  backupAccount,
  forgetKey,
  unwrapSecret,
  wrapSecret,
} from "./private.js";
import { log } from "./audit.js";

const headerSize = 4096;
const pattern = /^\d{13}-[a-f0-9-]+\.life$/;

const TABLES_PARENT_FIRST = [
  "settings",
  "protection",
  "members",
  "tasks",
  "events",
  "routines",
  "life",
  "engagements",
  "assignments",
  "roots",
  "repositories",
  "library",
  "records",
  "photos",
  "thumbnails",
  "galleries",
  "sites",
  "builds",
  "packages",
  "checksums",
];

const TABLES_CHILD_FIRST = [...TABLES_PARENT_FIRST].reverse();

const IDENTITY_TABLES = [
  "members",
  "tasks",
  "events",
  "routines",
  "life",
  "engagements",
  "assignments",
  "roots",
  "repositories",
  "library",
  "records",
  "photos",
  "sites",
  "builds",
];

function writeAll(fd, bytes, position = null) {
  for (let i = 0; i < bytes.length; ) {
    const n = writeSync(
      fd,
      bytes,
      i,
      bytes.length - i,
      position === null ? null : position + i,
    );
    if (!n) throw Error("Incomplete backup write");
    i += n;
  }
}

function encodeValue(value) {
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return { __b64: Buffer.from(value).toString("base64") };
  }
  return value;
}

function decodeValue(value) {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    typeof value.__b64 === "string"
  ) {
    return Buffer.from(value.__b64, "base64");
  }
  return value;
}

function writeEncrypted(account, outputPath, plaintext) {
  const target = openSync(outputPath, "wx", 0o600);
  try {
    const key = randomBytes(32);
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    const header = Buffer.alloc(headerSize, 32);
    writeAll(target, header);
    const hash = createHash("sha256");
    hash.update(plaintext);
    const enc = cipher.update(plaintext);
    const end = cipher.final();
    writeAll(target, enc);
    writeAll(target, end);
    const data = JSON.stringify({
      version: 2,
      key: wrapSecret(account, key).toString("base64"),
      iv: iv.toString("hex"),
      sha256: hash.digest("hex"),
      tag: cipher.getAuthTag().toString("hex"),
    });
    if (Buffer.byteLength(data) >= headerSize)
      throw Error("Oversized manifest");
    header.write(data);
    header[headerSize - 1] = 10;
    writeAll(target, header, 0);
    fsyncSync(target);
  } finally {
    closeSync(target);
  }
}

function readDecrypted(account, inputPath) {
  const source = openSync(inputPath, "r");
  try {
    const header = Buffer.alloc(headerSize);
    const bytes = readSync(source, header, 0, headerSize, 0);
    const endOfHeader = header.subarray(0, bytes).indexOf(10) + 1;
    if (!endOfHeader) throw Error("Missing manifest");
    const manifest = JSON.parse(header.subarray(0, endOfHeader).toString());
    const key = unwrapSecret(account, Buffer.from(manifest.key, "base64"));
    const cipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(manifest.iv, "hex"),
    );
    cipher.setAuthTag(Buffer.from(manifest.tag, "hex"));
    const chunks = [];
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(1024 * 1024);
    let pos = endOfHeader;
    for (;;) {
      const count = readSync(source, buffer, 0, buffer.length, pos);
      if (!count) break;
      pos += count;
      const out = cipher.update(buffer.subarray(0, count));
      hash.update(out);
      chunks.push(out);
    }
    const finalChunk = cipher.final();
    hash.update(finalChunk);
    chunks.push(finalChunk);
    if (hash.digest("hex") !== manifest.sha256)
      throw Error("Backup checksum failed");
    return Buffer.concat(chunks);
  } finally {
    closeSync(source);
  }
}

export const storageDir = (db) => (db.root || db).storageDir;
export const databaseFile = storageDir;

function directory(db) {
  const dir = storageDir(db);
  if (!dir) throw Error("No persistent database");
  const path = join(dir, "backups");
  mkdirSync(path, { recursive: true, mode: 0o700 });
  return path;
}

export function cleanStaging(db) {
  if (!storageDir(db)) return;
  const folder = directory(db);
  for (const name of readdirSync(folder)) {
    if (
      /^(?:\d{13}-[a-f0-9-]{36}\.life\.(?:part|sqlite)|[a-f0-9-]{36}\.restore)$/.test(
        name,
      )
    )
      rmSync(join(folder, name), { force: true });
  }
}

export function backups(db) {
  return storageDir(db)
    ? readdirSync(directory(db))
        .filter((f) => pattern.test(f))
        .sort()
        .reverse()
    : [];
}

export async function snapshot(db) {
  const id = Date.now() + "-" + randomUUID() + ".life";
  const file = join(directory(db), id);
  const part = file + ".part";
  try {
    const dump = await db.transaction(async (tx) => {
      await tx.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const tables = {};
      for (const table of TABLES_PARENT_FIRST) {
        const rows = await tx.all(`SELECT * FROM ${table}`);
        tables[table] = rows.map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([k, v]) => [k, encodeValue(v)]),
          ),
        );
      }
      return { format: "life-os-pg-backup-v1", tables };
    });
    writeEncrypted(
      backupAccount(db),
      part,
      Buffer.from(JSON.stringify(dump), "utf8"),
    );
    renameSync(part, file);
    await log(db, "Encrypted backup created");
    return id;
  } finally {
    rmSync(part, { force: true });
  }
}

export async function restore(db, id) {
  if (typeof id !== "string" || !pattern.test(id))
    throw Error("Invalid backup");
  const file = join(directory(db), id);
  let dump;
  try {
    const plaintext = readDecrypted(backupAccount(db), file);
    dump = JSON.parse(plaintext.toString("utf8"));
  } catch {
    throw Error("Backup checksum failed");
  }
  if (!dump || typeof dump.tables !== "object")
    throw Error("Backup checksum failed");

  await db.transaction(async (tx) => {
    for (const table of TABLES_CHILD_FIRST) {
      await tx.query(`DELETE FROM ${table}`);
    }
    for (const table of TABLES_PARENT_FIRST) {
      const rows = dump.tables[table];
      if (!Array.isArray(rows) || !rows.length) continue;
      for (const row of rows) {
        const cols = Object.keys(row).filter((c) => /^[a-z_]+$/.test(c));
        const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
        const values = cols.map((c) => decodeValue(row[c]));
        await tx.query(
          `INSERT INTO ${table}(${cols.join(", ")}) VALUES (${placeholders})`,
          values,
        );
      }
    }
    for (const table of IDENTITY_TABLES) {
      await tx.query(
        `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), (SELECT MAX(id) IS NOT NULL FROM ${table}))`,
        [table],
      );
    }
    await tx.query("UPDATE roots SET approved = 0");
    await log(tx, "Restored backup · Folders require revalidation");
  });
  forgetKey(db);
}
