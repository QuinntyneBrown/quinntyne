// Acceptance Test
// Traces to: L2-058
import test from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { start } from "../server/host.js";

test("private listeners and origin checks before routing", async (t) => {
  const host = await start(0);
  t.after(host.close);
  for (const address of ["127.0.0.1", "[::1]"]) {
    const url = "http://" + address + ":" + host.port + "/today";
    assert.equal((await fetch(url)).status, 200);
    for (const headers of [
      {},
      { origin: "https://example.org" },
      { origin: "null" },
    ])
      assert.equal((await fetch(url, { method: "POST", headers })).status, 403);
    const status = await new Promise((resolve, reject) => {
      request(url, { headers: { host: "example.org" } }, (res) => {
        res.resume();
        resolve(res.statusCode);
      })
        .on("error", reject)
        .end();
    });
    assert.equal(status, 403);
  }
});

test("configured localHost works over loopback with matching HTTPS origin", async (t) => {
  const host = await start(0, ":memory:", {
    localHosts: ["os.quinntyne.local"],
  });
  t.after(host.close);

  const send = (path, method, headers, body) =>
    new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          port: host.port,
          path,
          method,
          headers,
        },
        (res) => {
          res.resume();
          resolve(res.statusCode);
        },
      );
      req.on("error", reject);
      if (body) req.write(body);
      req.end();
    });

  assert.equal(
    await send("/today", "GET", {
      host: "os.quinntyne.local",
      "x-forwarded-proto": "https",
    }),
    200,
  );
  assert.equal(
    await send(
      "/api/tasks",
      "POST",
      {
        host: "os.quinntyne.local",
        origin: "https://os.quinntyne.local",
        "x-forwarded-proto": "https",
        "content-type": "application/json",
      },
      JSON.stringify({ title: "Local host task" }),
    ),
    200,
  );
  assert.equal(
    await send(
      "/api/tasks",
      "POST",
      {
        host: "os.quinntyne.local",
        origin: "https://evil.example",
        "x-forwarded-proto": "https",
        "content-type": "application/json",
      },
      JSON.stringify({ title: "Blocked" }),
    ),
    403,
  );
});
