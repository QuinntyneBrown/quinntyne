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
import { randomUUID, createHash } from "node:crypto";
import sharp from "sharp";
import { metadata } from "../server/github.js";
import { open } from "../server/data.js";
import { store } from "../server/store.js";
import { settings, diagnostic, health } from "../server/settings.js";
import { preparePhotos, photos, editPhoto } from "../server/photos.js";
import { databaseFile } from "../server/backup.js";
function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(), "life-verify-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "test.sqlite");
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
  const db = open(":memory:");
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
  photos(db, "POST", "/api/photos", data, () => {});
  const edited = await editPhoto(db, 1);
  photos(db, "PATCH", "/api/photos/1", edited, () => {});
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
    Buffer.from(db.prepare("SELECT master FROM photos").get().master),
    source,
  );
  assert.throws(() => db.exec("UPDATE photos SET master=x'00'"), /Immutable/);
});
test(
  "local credentials, bounded diagnostics and fresh health checks",
  { skip: process.platform !== "win32" },
  (t) => {
    const file = workspace(t),
      db = open(file);
    try {
      const secret = randomUUID();
      const entry = new Entry(
        "Quinntyne Life OS " +
          createHash("sha256").update(databaseFile(db)).digest("hex"),
        "Providers",
      );
      try {
        for (const method of ["POST", "GET"])
          settings(
            db,
            method,
            "/api/credential/Providers",
            { secret },
            (result) => assert.deepEqual(result, { configured: true }),
          );
        assert.ok(entry.getPassword() === secret);
        const base = join(file, "..", "service.log");
        for (let i = 0; i < 7; i++) {
          diagnostic(file, secret, secret, 20);
          truncateSync(base, 10000000);
        }
        diagnostic(file, secret, secret, 20);
        assert.equal(
          readdirSync(join(file, "..")).filter((n) =>
            n.startsWith("service.log"),
          ).length,
          5,
        );
        assert.equal(JSON.parse(readFileSync(base)).subsystem, "service");
        assert.ok(
          !readFileSync(file).includes(secret) &&
            !readFileSync(base).includes(secret),
        );
        const start = performance.now();
        const { checks } = health(db);
        assert.ok(performance.now() - start < 2000);
        assert.equal(checks["Local database"].status, "healthy");
        assert.equal(checks["Backup freshness"].status, "degraded");
      } finally {
        entry.deleteCredential();
      }
    } finally {
      db.close();
    }
  },
);
test(
  "abrupt exit preserves committed data, rolls back staging and recovers running work",
  { skip: process.platform !== "win32", timeout: 20000 },
  async (t) => {
    const file = workspace(t);
    const child = spawn(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
 import {open} from './apps/workspace/server/data.js'
 import {store} from './apps/workspace/server/store.js'
 const db=open(process.argv[1])
 store(db,'jobs').add({status:'running'})
 db.exec("INSERT INTO tasks(title) VALUES ('Saved'); INSERT INTO sites(host,template,pages) VALUES ('test.example','Personal','[]'); INSERT INTO builds(site,version,pages,archive) VALUES (1,'r001','[]',x'010203'); BEGIN IMMEDIATE; UPDATE builds SET archive=x'04'")
 process.send('ready')
 setInterval(()=>{},10000)
 `,
        file,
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
    const db = open(file);
    try {
      assert.equal(db.prepare("SELECT title FROM tasks").get().title, "Saved");
      assert.equal(
        db.prepare("SELECT hex(archive) bytes FROM builds").get().bytes,
        "010203",
      );
      assert.equal(store(db, "jobs").all()[0].status, "failed");
      assert.equal(
        db.prepare("SELECT operation FROM activity").get().operation,
        "Interrupted job recovered",
      );
    } finally {
      db.close();
    }
  },
);
