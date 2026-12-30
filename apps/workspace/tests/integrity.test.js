// Acceptance Test
// Traces to: L2-013, L2-060, L2-063, L2-072, L2-073
import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  truncateSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { Entry } from "@napi-rs/keyring";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import sharp from "sharp";
import { metadata } from "../server/github.js";
import { open } from "../server/data.js";
import { store } from "../server/store.js";
import { settings, diagnostic, health } from "../server/settings.js";
import { preparePhotos, photos, editPhoto } from "../server/photos.js";
import { storageDir } from "../server/backup.js";
import { DEFAULT_TEST_DATABASE_URL, dropSchema } from "../server/db.js";
import { clearSecretKey, protectionAccount } from "../server/private.js";

function tempWorkspace(t) {
  const dir = mkdtempSync(join(tmpdir(), "life-verify-"));
  const schema = `t_int_${randomBytes(6).toString("hex")}`;
  t.after(async () => {
    await dropSchema(DEFAULT_TEST_DATABASE_URL, schema).catch(() => {});
    rmSync(dir, { recursive: true, force: true });
  });
  return {
    dir,
    schema,
    target: {
      connectionString: DEFAULT_TEST_DATABASE_URL,
      schema,
      persistent: true,
      storageDir: dir,
    },
  };
}

test("read subsequent GitHub pages only from the selected repository", async () => {
  const urls = [];
  const rows = await metadata(
    "https://github.com/example/repo",
    "issues",
    async (url) => {
      urls.push(url);
      return Response.json([{ number: urls.length }], {
        headers: urls.length === 1 ? { link: '<next>; rel="next"' } : {},
      });
    },
  );
  assert.equal(urls[1], urls[0] + "&page=2");
  assert.deepEqual(
    rows.map((r) => r.number),
    [1, 2],
  );
});

test("preserve masters and scrub metadata from every derivative", async (t) => {
  const db = await open(":memory:");
  t.after(() => db.close());
  const source = await sharp({
    create: { width: 3000, height: 500, channels: 3, background: "red" },
  })
    .withExif({ IFD0: { Artist: "Private artist" } })
    .jpeg()
    .toBuffer();
  assert.ok((await sharp(source).metadata()).exif);
  const data = await preparePhotos({
    collection: "Test",
    files: [{ bytes: source.toString("base64"), name: "photo.jpg" }],
  });
  await photos(db, "POST", "/api/photos", data, () => {});
  const edited = await editPhoto(db, 1);
  await photos(db, "PATCH", "/api/photos/1", edited, () => {});
  for (const [image, width] of [
    [data.files[0].preview, 1800],
    [data.files[0].thumb, 400],
    [edited, 2400],
  ]) {
    const info = await sharp(image).metadata();
    assert.equal(info.exif, undefined);
    assert.ok(info.width <= width);
  }
  assert.deepEqual(
    Buffer.from((await db.one("SELECT master FROM photos LIMIT 1")).master),
    source,
  );
  await assert.rejects(
    () => db.exec("UPDATE photos SET master = decode('00', 'hex')"),
    /Immutable/,
  );
});

test("local credentials, bounded diagnostics and fresh health checks", async (t) => {
  const { dir, target } = tempWorkspace(t);
  const db = await open(target);
  const secret = randomUUID();
  const entry = new Entry(
    "Quinntyne Life OS " +
      createHash("sha256").update(db.identity).digest("hex"),
    "Providers",
  );
  try {
    for (const method of ["POST", "GET"]) {
      await settings(
        db,
        method,
        "/api/credential/Providers",
        { secret },
        (result) => assert.deepEqual(result, { configured: true }),
      );
    }
    assert.ok(entry.getPassword() === secret);
    const logDir = storageDir(db);
    const base = join(logDir, "service.log");
    for (let i = 0; i < 7; i++) {
      diagnostic(logDir, secret, secret, 20);
      truncateSync(base, 10000000);
    }
    diagnostic(logDir, secret, secret, 20);
    assert.equal(
      readdirSync(dir).filter((n) => n.startsWith("service.log")).length,
      5,
    );
    assert.equal(JSON.parse(readFileSync(base, "utf8")).subsystem, "service");
    assert.ok(!readFileSync(base, "utf8").includes(secret));
    const start = performance.now();
    const { checks } = await health(db);
    assert.ok(performance.now() - start < 2000);
    assert.equal(checks["Local database"].status, "healthy");
    assert.equal(checks["Backup freshness"].status, "degraded");
  } finally {
    try {
      entry.deleteCredential();
    } catch {}
    clearSecretKey(protectionAccount(db));
    await db.close();
  }
});

test(
  "abrupt exit preserves committed data, rolls back staging and recovers running work",
  { timeout: 20000 },
  async (t) => {
    const { dir, schema, target } = tempWorkspace(t);
    const child = spawn(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
import { open } from './apps/workspace/server/data.js';
import { store } from './apps/workspace/server/store.js';
import pg from 'pg';
const target = {
  connectionString: process.argv[1],
  schema: process.argv[2],
  persistent: true,
  storageDir: process.argv[3],
};
const db = await open(target);
await store(db, 'jobs').add({ status: 'running' });
await db.exec("INSERT INTO tasks(title) VALUES ('Saved'); INSERT INTO sites(host,template,pages) VALUES ('test.example','Personal','[]'); INSERT INTO builds(site,version,pages,archive) VALUES (1,'r001','[]',decode('010203','hex'));");
const client = new pg.Client({ connectionString: process.argv[1], options: '-c search_path=' + process.argv[2] + ',public' });
await client.connect();
await client.query("BEGIN");
await client.query("UPDATE builds SET archive = decode('04','hex')");
process.send('ready');
setInterval(() => {}, 10000);
        `,
        DEFAULT_TEST_DATABASE_URL,
        schema,
        dir,
      ],
      { windowsHide: true, stdio: ["ignore", "ignore", "inherit", "ipc"] },
    );
    try {
      await Promise.race([
        once(child, "message"),
        once(child, "exit").then(() => {
          throw Error("Startup failed");
        }),
      ]);
    } finally {
      if (child.exitCode === null) {
        const done = once(child, "exit");
        child.kill("SIGKILL");
        await done;
      }
    }
    const db = await open(target);
    try {
      assert.equal(
        (await db.one("SELECT title FROM tasks LIMIT 1")).title,
        "Saved",
      );
      assert.equal(
        (
          await db.one("SELECT encode(archive, 'hex') AS bytes FROM builds LIMIT 1")
        ).bytes,
        "010203",
      );
      assert.equal((await store(db, "jobs").all())[0].status, "failed");
      assert.equal(
        (await db.one("SELECT operation FROM activity LIMIT 1")).operation,
        "Interrupted job recovered",
      );
    } finally {
      clearSecretKey(protectionAccount(db));
      await db.close();
    }
  },
);
