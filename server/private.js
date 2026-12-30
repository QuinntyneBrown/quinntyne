import { spawnSync } from "node:child_process";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { join } from "node:path";

const keys = new WeakMap();
export const forgetKey = (db) => keys.delete(db);
export function dpapi(data, operation) {
  if (process.platform !== "win32")
    throw Error("Windows account protection required");
  const exe = join(
    process.env.SystemRoot,
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  const command = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$data=[Convert]::FromBase64String([Console]::In.ReadToEnd())",
    "$result=[Security.Cryptography.ProtectedData]::" +
      operation +
      "($data,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Write([Convert]::ToBase64String($result))",
  ].join("\n");
  const result = spawnSync(
    exe,
    ["-NoProfile", "-NonInteractive", "-Command", command],
    {
      input: Buffer.from(data).toString("base64"),
      windowsHide: true,
      timeout: 8000,
      encoding: "utf8",
    },
  );
  if (result.status !== 0 || !result.stdout)
    throw Error("Key protection unavailable");
  return Buffer.from(result.stdout, "base64");
}
function key(db) {
  if (keys.has(db)) return keys.get(db);
  let secret = randomBytes(32);
  if (db.prepare("PRAGMA database_list").get().file) {
    db.exec(
      "CREATE TABLE IF NOT EXISTS protection (id INTEGER PRIMARY KEY CHECK(id=1), wrapped BLOB NOT NULL)",
    );
    const existing = db
      .prepare("SELECT wrapped FROM protection WHERE id=1")
      .get();
    if (existing) secret = dpapi(existing.wrapped, "Unprotect");
    else
      db.prepare("INSERT INTO protection VALUES (1,?)").run(
        dpapi(secret, "Protect"),
      );
  }
  keys.set(db, secret);
  return secret;
}
export function protect(db, area, text) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(db), nonce);
  cipher.setAAD(Buffer.from(area));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), body]);
}
export function reveal(db, area, data) {
  const cipher = createDecipheriv("aes-256-gcm", key(db), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(area));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString();
}
