import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  randomUUID,
} from "node:crypto";
import { join, dirname } from "node:path";
import {
  mkdirSync,
  readdirSync,
  openSync,
  readSync,
  writeSync,
  closeSync,
  fsyncSync,
  rmSync,
  renameSync,
} from "node:fs";
import { dpapi, forgetKey } from "./private.js";
import { log } from "./audit.js";

const headerSize = 4096;
function write(fd, bytes, position = null) {
  for (let i = 0; i < bytes.length;) {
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
function transform(input, output, encrypt) {
  const source = openSync(input, "r");
  try {
    const target = openSync(output, "wx", 0o600);
    try {
      let pos = 0,
        manifest,
        cipher;
      const header = Buffer.alloc(headerSize, 32);
      const hash = createHash("sha256");
      if (encrypt) {
        const key = randomBytes(32),
          iv = randomBytes(12);
        cipher = createCipheriv("aes-256-gcm", key, iv);
        manifest = {
          key: dpapi(key, "Protect").toString("base64"),
          iv: iv.toString("hex"),
        };
        write(target, header);
      } else {
        const bytes = readSync(source, header, 0, headerSize, 0);
        pos = header.subarray(0, bytes).indexOf(10) + 1;
        if (!pos) throw Error("Missing manifest");
        manifest = JSON.parse(header.subarray(0, pos).toString());
        cipher = createDecipheriv(
          "aes-256-gcm",
          dpapi(Buffer.from(manifest.key, "base64"), "Unprotect"),
          Buffer.from(manifest.iv, "hex"),
        );
        cipher.setAuthTag(Buffer.from(manifest.tag, "hex"));
      }
      const buffer = Buffer.alloc(1024 * 1024);
      for (;;) {
        const count = readSync(source, buffer, 0, buffer.length, pos);
        if (!count) break;
        pos += count;
        const inputChunk = buffer.subarray(0, count);
        const result = cipher.update(inputChunk);
        hash.update(encrypt ? inputChunk : result);
        write(target, result);
      }
      const end = cipher.final();
      write(target, end);
      if (!encrypt) hash.update(end);
      const sha256 = hash.digest("hex");
      if (encrypt) {
        const data = JSON.stringify({
          ...manifest,
          sha256,
          tag: cipher.getAuthTag().toString("hex"),
        });
        if (Buffer.byteLength(data) >= headerSize)
          throw Error("Oversized manifest");
        header.write(data);
        header[headerSize - 1] = 10;
        write(target, header, 0);
      } else if (sha256 !== manifest.sha256)
        throw Error("Backup checksum failed");
      fsyncSync(target);
    } finally {
      closeSync(target);
    }
  } finally {
    closeSync(source);
  }
}
export const databaseFile = (db) =>
  db.prepare("PRAGMA database_list").get().file;
function directory(db) {
  const file = databaseFile(db);
  if (!file) throw Error("No persistent database");
  const path = join(dirname(file), "backups");
  mkdirSync(path, { recursive: true });
  return path;
}
const pattern = /^\d{13}-[a-f0-9-]+\.life$/;
export function cleanStaging(db) {
  if (!databaseFile(db)) return;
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
  return databaseFile(db)
    ? readdirSync(directory(db))
        .filter((f) => pattern.test(f))
        .sort()
        .reverse()
    : [];
}
export function snapshot(db) {
  const id = Date.now() + "-" + randomUUID() + ".life";
  const file = join(directory(db), id);
  const temp = file + ".sqlite";
  try {
    db.prepare("VACUUM INTO ?").run(temp);
    transform(temp, file + ".part", true);
    renameSync(file + ".part", file);
    log(db, "Encrypted backup created");
    return id;
  } finally {
    rmSync(temp, { force: true });
    rmSync(file + ".part", { force: true });
  }
}
export function restore(db, id) {
  if (typeof id !== "string" || !pattern.test(id))
    throw Error("Invalid backup");
  const file = join(directory(db), id);
  const temp = join(directory(db), randomUUID() + ".restore");
  try {
    try {
      transform(file, temp, false);
    } catch {
      throw Error("Backup checksum failed");
    }
    db.prepare("ATTACH DATABASE ? AS restored").run(temp);
    try {
      if (
        db.prepare("PRAGMA restored.integrity_check").get().integrity_check !==
        "ok"
      )
        throw Error("Backup checksum failed");
      const names = db
        .prepare(
          "SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        )
        .all();
      db.exec("BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON");
      try {
        for (const { name } of names) {
          if (!/^[a-z_]+$/.test(name) || name === "activity") continue;
          db.exec("DELETE FROM main." + name);
          if (
            db
              .prepare(
                "SELECT 1 FROM restored.sqlite_master WHERE type='table' AND name=?",
              )
              .get(name)
          )
            db.exec(
              "INSERT INTO main." + name + " SELECT * FROM restored." + name,
            );
        }
        db.exec("UPDATE roots SET approved=0");
        log(db, "Restored backup · Folders require revalidation");
        db.exec("COMMIT");
        forgetKey(db);
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    } finally {
      db.exec("DETACH DATABASE restored");
    }
  } finally {
    rmSync(temp, { force: true });
  }
}
