import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverSites } from "../scripts/build-public-sites.js";
import { discoverLocalTargets, startGateway } from "../scripts/local-gateway.js";
import { start as startWorkspace } from "../apps/workspace/server/host.js";

function requestLocal({
  protocol,
  port,
  path,
  method = "GET",
  headers,
  ca,
  body,
  servername,
}) {
  const lib = protocol === "https" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method,
        headers,
        servername: servername || headers?.host?.split(":")[0],
        ca,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

test("local targets are auto-discovered without hardcoded site slugs", () => {
  const targets = discoverLocalTargets();
  const hosts = new Set(targets.map((t) => t.host));
  for (const expected of [
    "quinntyne.local",
    "coaching.quinntyne.local",
    "events.quinntyne.local",
    "marketplace.quinntyne.local",
    "photography.quinntyne.local",
    "spin.quinntyne.local",
    "os.quinntyne.local",
  ]) {
    assert.ok(hosts.has(expected), `missing expected localHost: ${expected}`);
  }

  for (const script of ["scripts/local-gateway.js", "scripts/deploy-local.js"]) {
    const content = readFileSync(script, "utf8");
    for (const slug of discoverSites()) {
      assert.ok(
        !new RegExp(`["'\`]${slug}["'\`]`).test(content),
        `${script} hardcodes site slug "${slug}"`,
      );
    }
  }
});

test("local gateway redirects HTTP to HTTPS, serves all static sites, proxies workspace, and rejects unknown hosts", async (t) => {
  const tlsDir = mkdtempSync(join(tmpdir(), "quinntyne-gw-"));
  const workspace = await startWorkspace(0, ":memory:", {
    localHosts: ["os.quinntyne.local"],
  });
  const gateway = await startGateway({
    httpPort: 0,
    httpsPort: 0,
    workspacePort: workspace.port,
    tlsDir,
  });
  const ca = readFileSync(gateway.tls.caPath);

  t.after(async () => {
    await gateway.close();
    await workspace.close();
    rmSync(tlsDir, { recursive: true, force: true });
  });

  for (const target of gateway.targets) {
    const redirect = await requestLocal({
      protocol: "http",
      port: gateway.httpPort,
      path: target.kind === "workspace" ? "/today" : "/",
      headers: { host: target.host },
    });
    assert.equal(redirect.status, 308);
    assert.equal(
      redirect.headers.location,
      `https://${target.host}${target.kind === "workspace" ? "/today" : "/"}`,
    );

    if (target.kind === "site") {
      const res = await requestLocal({
        protocol: "https",
        port: gateway.httpsPort,
        path: "/",
        headers: { host: target.host },
        ca,
      });
      assert.equal(res.status, 200, `${target.host} should return 200`);
      assert.match(res.body, /<html/i);
      assert.ok(res.headers["content-security-policy"]);
    }
  }

  const wsPage = await requestLocal({
    protocol: "https",
    port: gateway.httpsPort,
    path: "/today",
    headers: { host: "os.quinntyne.local" },
    ca,
  });
  assert.equal(wsPage.status, 200);
  assert.match(wsPage.body, /<html/i);

  const wsCreate = await requestLocal({
    protocol: "https",
    port: gateway.httpsPort,
    path: "/api/tasks",
    method: "POST",
    headers: {
      host: "os.quinntyne.local",
      origin: "https://os.quinntyne.local",
      "content-type": "application/json",
    },
    ca,
    body: JSON.stringify({ title: "Gateway task" }),
  });
  assert.equal(wsCreate.status, 200);
  assert.equal(JSON.parse(wsCreate.body).title, "Gateway task");

  const unknown = await requestLocal({
    protocol: "https",
    port: gateway.httpsPort,
    path: "/",
    headers: { host: "unknown.local" },
    servername: "os.quinntyne.local",
    ca,
  });
  assert.equal(unknown.status, 421);
});
