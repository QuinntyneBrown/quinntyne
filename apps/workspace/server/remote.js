import { randomBytes } from "node:crypto";
import { verify, hash } from "@node-rs/argon2";
import { TOTP, Secret } from "otpauth";
import { Entry } from "@napi-rs/keyring";
import { readFileSync } from "node:fs";
import { isIP } from "node:net";

const vault = () => new Entry("Quinntyne Life OS", "remote-owner");
export async function enroll() {
  if (!process.stdout.isTTY)
    throw Error("Set up credentials from an interactive local terminal.");
  if (vault().getPassword()) throw Error("Remote owner already configured.");
  const password = randomBytes(24).toString("base64url");
  const secret = new Secret({ size: 20 }).base32;
  const passwordHash = await hash(password, {
    algorithm: 2,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
  vault().setPassword(JSON.stringify({ passwordHash, secret }));
  console.log(
    "Save the owner password in your password manager and enter the TOTP secret in your authenticator. Clear the terminal afterwards.",
  );
  console.log("Owner password", password);
  console.log("TOTP secret", secret);
}
export function configuration([address, hostname, certificate, privateKey]) {
  if (
    isIP(address) !== 4 ||
    address === "0.0.0.0" ||
    !hostname ||
    !/^[-a-z0-9.]+$/.test(hostname)
  )
    throw Error("Provide one IPv4 interface and its certificate hostname.");
  const credentials = vault().getPassword();
  if (!credentials) throw Error("Enroll a remote owner first.");
  return {
    address,
    hostname,
    cert: readFileSync(certificate),
    key: readFileSync(privateKey),
    ...JSON.parse(credentials),
  };
}

const form = `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Life OS · Owner sign in</title><main><h1>Owner sign in</h1>
<form method="post" action="/login">
<p><label>Password <input required type="password" name="password" autocomplete="current-password"></label></p>
<p><label>Authenticator code <input required name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}"></label></p>
<button>Sign in</button></form></main></html>`;
export function authenticate({ passwordHash, secret }) {
  const sessions = new Map();
  const totp = new TOTP({ secret });
  let failures = [],
    lockedUntil = 0,
    lastStep = -1,
    pending = false;
  return async (req, res) => {
    const now = Date.now();
    for (const [id, s] of sessions)
      if (now - s.last >= 1800000 || now - s.start >= 43200000)
        sessions.delete(id);
    const token = req.headers.cookie?.match(
      /(?:^|;\s*)__Host-owner=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    const session = sessions.get(token);
    if (session && req.url === "/logout" && req.method === "POST") {
      sessions.delete(token);
      res.setHeader(
        "Set-Cookie",
        "__Host-owner=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict",
      );
      res.writeHead(303, { location: "/today" }).end();
      return false;
    }
    if (session) {
      session.last = now;
      return true;
    }
    if (now < lockedUntil || pending) {
      res.writeHead(429).end("Sign-in temporarily unavailable.");
      return false;
    }
    if (req.url === "/login" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) {
          res.writeHead(400).end();
          return false;
        }
      }
      if (pending || Date.now() < lockedUntil) {
        res.writeHead(429).end();
        return false;
      }
      pending = true;
      try {
        const input = new URLSearchParams(body);
        const code = input.get("code") || "";
        const step = Math.floor(now / 30000);
        if (
          (await verify(passwordHash, input.get("password") || "")) &&
          step > lastStep &&
          /^\d{6}$/.test(code) &&
          totp.validate({ token: code, timestamp: now, window: 0 }) === 0
        ) {
          lastStep = step;
          failures = [];
          const id = randomBytes(32).toString("hex");
          sessions.set(id, { start: now, last: now });
          res.setHeader(
            "Set-Cookie",
            "__Host-owner=" +
              id +
              "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200",
          );
          res.writeHead(303, { location: "/today" }).end();
          return false;
        }
        failures = failures.filter((t) => now - t < 900000);
        failures.push(now);
        if (failures.length >= 5) lockedUntil = now + 900000;
      } finally {
        pending = false;
      }
    }
    res
      .writeHead(401, { "Content-Type": "text/html; charset=utf-8" })
      .end(form);
    return false;
  };
}
