import { Entry } from "@napi-rs/keyring";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const SERVICE = "Quinntyne Life OS";
const keys = new WeakMap();

export const forgetKey = (db) => keys.delete(db.root || db);

function accountFor(db, suffix) {
  const root = db.root || db;
  const id = root.identity || root.storageDir || "default";
  return `${suffix}-${createHash("sha256").update(id).digest("hex").slice(0, 24)}`;
}

export const protectionAccount = (db) => accountFor(db, "db-kek");
export const backupAccount = (db) => accountFor(db, "backup-kek");

function readOrCreateKek(account, create) {
  const entry = new Entry(SERVICE, account);
  const existing = entry.getPassword();
  if (existing) return Buffer.from(existing, "hex");
  if (!create) throw new Error("Key protection unavailable");
  const kek = randomBytes(32);
  entry.setPassword(kek.toString("hex"));
  return kek;
}

export function clearSecretKey(account) {
  try {
    new Entry(SERVICE, account).deleteCredential();
  } catch {}
}

export function wrapSecret(account, secretBytes) {
  const kek = readOrCreateKek(account, true);
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", kek, nonce);
  const body = Buffer.concat([cipher.update(secretBytes), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]);
}

export function unwrapSecret(account, wrappedBlob) {
  const kek = readOrCreateKek(account, false);
  const data = Buffer.from(wrappedBlob);
  const cipher = createDecipheriv("aes-256-gcm", kek, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]);
}

async function key(db) {
  const root = db.root || db;
  if (keys.has(root)) return keys.get(root);
  let secret = randomBytes(32);
  if (root.persistent) {
    await db.exec(
      "CREATE TABLE IF NOT EXISTS protection (id INTEGER PRIMARY KEY CHECK(id=1), wrapped BYTEA NOT NULL)",
    );
    const existing = await db.one(
      "SELECT wrapped FROM protection WHERE id = 1",
    );
    if (existing) {
      secret = unwrapSecret(protectionAccount(root), existing.wrapped);
    } else {
      const wrapped = wrapSecret(protectionAccount(root), secret);
      const inserted = await db.one(
        "INSERT INTO protection(id, wrapped) VALUES (1, $1) ON CONFLICT (id) DO NOTHING RETURNING wrapped",
        [wrapped],
      );
      if (!inserted) {
        const reloaded = await db.one(
          "SELECT wrapped FROM protection WHERE id = 1",
        );
        secret = unwrapSecret(protectionAccount(root), reloaded.wrapped);
      }
    }
  }
  keys.set(root, secret);
  return secret;
}

export async function protect(db, area, text) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await key(db), nonce);
  cipher.setAAD(Buffer.from(area));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]);
}

export async function reveal(db, area, data) {
  const buf = Buffer.from(data);
  const cipher = createDecipheriv(
    "aes-256-gcm",
    await key(db),
    buf.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(area));
  cipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([
    cipher.update(buf.subarray(28)),
    cipher.final(),
  ]).toString();
}
