// Acceptance Test
// Traces to: L2-058, L2-059
import test from "node:test";
import assert from "node:assert/strict";
import { generate } from "selfsigned";
import { TOTP, Secret } from "otpauth";
import { hash } from "@node-rs/argon2";
import { request } from "node:https";
import { start } from "../server/host.js";

test("TLS requires password plus fresh TOTP and locks after five failures", async (t) => {
  const { cert, private: key } = await generate(
    [{ name: "commonName", value: "localhost" }],
    { keySize: 2048 },
  );
  const totp = new TOTP({ secret: new Secret() });
  const remote = {
    cert,
    key,
    address: "127.0.0.1",
    hostname: "localhost",
    passwordHash: await hash("temporary test password", { algorithm: 2 }),
    secret: totp.secret.base32,
  };
  const host = await start(0, ":memory:", { remote });
  t.after(host.close);
  function send(path, data, cookie = "") {
    return new Promise((resolve, reject) => {
      const authority = "localhost:" + host.port;
      const req = request(
        {
          hostname: "127.0.0.1",
          port: host.port,
          servername: "localhost",
          ca: cert,
          path,
          method: data ? "POST" : "GET",
          headers: {
            host: authority,
            origin: "https://" + authority,
            cookie,
            "content-type": "application/x-www-form-urlencoded",
          },
        },
        (res) => {
          res.resume();
          resolve({
            status: res.statusCode,
            cookie: res.headers["set-cookie"]?.[0],
            protocol: res.socket.getProtocol(),
          });
        },
      );
      req.on("error", reject);
      req.end(data ? new URLSearchParams(data).toString() : undefined);
    });
  }
  assert.equal((await send("/today")).status, 401);
  assert.equal((await send("/api/tasks")).status, 401);
  const data = { password: "temporary test password", code: totp.generate() };
  const login = await send("/login", data);
  assert.equal(login.protocol, "TLSv1.3");
  assert.equal(login.status, 303);
  assert.match(login.cookie, /HttpOnly; Secure; SameSite=Strict/);
  assert.equal(
    (await send("/today", null, login.cookie.split(";")[0])).status,
    200,
  );
  for (let i = 0; i < 5; i++)
    assert.equal((await send("/login", data)).status, 401);
  assert.equal((await send("/login", data)).status, 429);
});

test("limited viewer can read tasks but cannot open private pages, data or writes", async (t) => {
  const host = await start(0, ":memory:", { viewer: true });
  t.after(host.close);
  const origin = "http://127.0.0.1:" + host.port;
  assert.equal((await fetch(origin + "/api/tasks")).status, 200);
  for (const path of [
    "/life-records",
    "/api/life/Health",
    "/api/studio",
    "/api/export/1",
  ]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 403);
    assert.match(await response.text(), /Back to Today/);
  }
  assert.equal(
    (
      await fetch(origin + "/api/tasks", {
        method: "POST",
        headers: { origin },
      })
    ).status,
    403,
  );
});
