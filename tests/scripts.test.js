// Acceptance Test
// Traces to: L2-090
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import test from "node:test";

import { discoverSites } from "../scripts/build-public-sites.js";

const SITES = discoverSites();

const EXPECTED_SCRIPTS = [
  "start",
  "start:workspace",
  "start:personal",
  "start:portfolio",
  "start:coaching",
  "start:marketplace",
  "start:spin",
  "start:events",
  "start:sites",
  "start:all",
  "build",
  "build:all",
  "build:workspace",
  "build:sites",
  "build:personal",
  "build:portfolio",
  "build:coaching",
  "build:marketplace",
  "build:spin",
  "build:events",
  "screenshots",
  "pretest",
  "test",
];

function rawGet(port, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path, method: "GET" },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

test("package.json declares individual and combined build, start, and screenshot scripts", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  for (const name of EXPECTED_SCRIPTS) {
    assert.equal(typeof pkg.scripts?.[name], "string", `missing script: ${name}`);
    assert.ok(pkg.scripts[name].trim().length > 0, `empty script: ${name}`);
  }
});

test("selective public-site build succeeds for one site and rejects unknown site names", () => {
  const ok = spawnSync(
    process.execPath,
    ["scripts/build-public-sites.js", "personal"],
    { encoding: "utf8" },
  );
  assert.equal(ok.status, 0, ok.stderr || ok.stdout);
  for (const file of [
    "dist/personal/index.html",
    "dist/personal/site.js",
    "dist/personal/site.css",
    "dist/personal/_headers",
    "dist/personal/fonts/sans.woff2",
    "dist/personal/images/avatar-400.webp",
  ]) {
    assert.ok(existsSync(file), `missing build artifact: ${file}`);
  }

  const bad = spawnSync(
    process.execPath,
    ["scripts/build-public-sites.js", "unknown-site"],
    { encoding: "utf8" },
  );
  assert.notEqual(bad.status, 0, "expected unknown site name to fail");
});

test("workspace build check succeeds via scripts/dev.js", () => {
  const res = spawnSync(
    process.execPath,
    ["scripts/dev.js", "build", "workspace"],
    { encoding: "utf8" },
  );
  assert.equal(res.status, 0, res.stderr || res.stdout);
});

test("single-site server redirects root, applies _headers, isolates other sites, and blocks traversal", async (t) => {
  const { serveSites } = await import("../scripts/dev.js");
  const server = await serveSites({
    sites: ["personal"],
    port: 0,
    build: false,
  });
  t.after(() => server.close());

  const root = await rawGet(server.port, "/");
  assert.equal(root.status, 302);
  assert.equal(root.headers.location, "/personal/");

  const noSlash = await rawGet(server.port, "/personal");
  assert.equal(noSlash.status, 302);
  assert.equal(noSlash.headers.location, "/personal/");

  const home = await rawGet(server.port, "/personal/");
  assert.equal(home.status, 200);
  assert.match(home.headers["content-type"] || "", /text\/html/);
  assert.equal(home.headers["x-content-type-options"], "nosniff");
  assert.equal(home.headers["referrer-policy"], "no-referrer");
  const headersFile = readFileSync("dist/personal/_headers", "utf8");
  const expectedCsp = headersFile
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith("Content-Security-Policy:"))
    ?.split(":")
    .slice(1)
    .join(":")
    .trim();
  assert.ok(expectedCsp);
  assert.equal(home.headers["content-security-policy"], expectedCsp);

  assert.equal(
    (await rawGet(server.port, "/personal/fonts/sans.woff2")).status,
    200,
  );
  assert.equal(
    (await rawGet(server.port, "/personal/images/avatar-400.webp")).status,
    200,
  );
  assert.equal((await rawGet(server.port, "/coaching/")).status, 404);
  assert.equal((await rawGet(server.port, "/personal/_headers")).status, 404);

  const rawTraversal = await rawGet(server.port, "/../package.json");
  assert.ok([403, 404].includes(rawTraversal.status), String(rawTraversal.status));
  const encodedTraversal = await rawGet(server.port, "/%2e%2e/package.json");
  assert.ok(
    [403, 404].includes(encodedTraversal.status),
    String(encodedTraversal.status),
  );
});

test("startAll serves workspace and all six public sites together on loopback", async (t) => {
  const { startAll } = await import("../scripts/dev.js");
  const running = await startAll({
    workspacePort: 0,
    sitesPort: 0,
    dbFile: ":memory:",
    build: false,
  });
  t.after(() => running.close());

  const workspace = await rawGet(running.workspace.port, "/today");
  assert.equal(workspace.status, 200);

  const hub = await rawGet(running.sites.port, "/");
  assert.equal(hub.status, 200);
  for (const site of SITES) {
    assert.ok(hub.body.includes(`/${site}/`), `hub missing link to ${site}`);
    const page = await rawGet(running.sites.port, `/${site}/`);
    assert.equal(page.status, 200, `failed to serve ${site}`);
    assert.equal(page.headers["x-content-type-options"], "nosniff");
    assert.equal(page.headers["referrer-policy"], "no-referrer");
    assert.ok(page.headers["content-security-policy"], `missing CSP on ${site}`);
  }
});

test("server/main.js honors --port 0 and --db :memory: and exits cleanly on SIGTERM", async () => {
  const child = spawn(
    process.execPath,
    ["apps/workspace/server/main.js", "--port", "0", "--db", ":memory:"],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  let stderr = "";
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for server: ${output} ${stderr}`)),
      8000,
    );
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
      const match = output.match(
        /Life OS running at (http:\/\/127\.0\.0\.1:(\d+)\/today)/,
      );
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Server exited early with code ${code}: ${stderr}`));
    });
  });

  const res = await fetch(url);
  assert.equal(res.status, 200);

  const exited = new Promise((resolve) =>
    child.once("exit", (code, signal) => resolve({ code, signal })),
  );
  child.kill("SIGTERM");
  const outcome = await exited;
  assert.ok(outcome.code === 0 || outcome.signal === "SIGTERM");
});

test("docs/screenshots contains valid PNG captures and index for all seven sites", () => {
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const indexPath = "docs/screenshots/README.md";
  assert.ok(existsSync(indexPath), `missing ${indexPath}`);
  const index = readFileSync(indexPath, "utf8");

  for (const name of ["workspace", ...SITES]) {
    const file = `docs/screenshots/${name}.png`;
    assert.ok(existsSync(file), `missing screenshot: ${file}`);
    const stat = statSync(file);
    assert.ok(stat.size > 5000, `screenshot unexpectedly small: ${file} (${stat.size})`);
    const header = readFileSync(file).subarray(0, 8);
    assert.deepEqual(header, pngMagic, `invalid PNG header: ${file}`);
    assert.ok(index.includes(`${name}.png`), `README missing ${name}.png`);
  }
});
