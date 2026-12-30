import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createServer as secureServer } from "node:https";
import { authenticate } from "./remote.js";
import { pages } from "../frontend/pages.js";
import { once } from "node:events";
import { open } from "./data.js";
import { route } from "./routes.js";
import { tick } from "./jobs.js";
import { maintain, diagnostic } from "./settings.js";
import { storageDir } from "./backup.js";

function readWorkspaceLocalHosts() {
  try {
    const configUrl = new URL("../workspace.json", import.meta.url);
    if (!existsSync(configUrl)) return [];
    const config = JSON.parse(readFileSync(configUrl, "utf8"));
    return config.localHost ? [config.localHost] : [];
  } catch {
    return [];
  }
}

export async function start(
  port = 4280,
  file = ":memory:",
  { readOnly = false, viewer = false, remote, localHosts } = {},
) {
  readOnly = readOnly || viewer;
  const authorize = remote && authenticate(remote);
  const effectiveLocalHosts = remote
    ? []
    : localHosts ??
      (process.env.LOCAL_HOSTS
        ? process.env.LOCAL_HOSTS.split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        : readWorkspaceLocalHosts().map((s) => s.toLowerCase()));
  const db = await open(file);
  const storage = storageDir(db);
  const servers = [];
  let ticking = false;
  let maintaining = false;
  const close = () =>
    Promise.all(
      servers.map((server) => new Promise((resolve) => server.close(resolve))),
    ).finally(() => db.close());
  try {
    for (const address of remote ? [remote.address] : ["127.0.0.1", "::1"]) {
      const listen = remote
        ? (handler) =>
            secureServer(
              { key: remote.key, cert: remote.cert, minVersion: "TLSv1.3" },
              handler,
            )
        : createServer;
      const server = listen(async (req, res) => {
        const started = performance.now();
        res.once("finish", () => {
          try {
            diagnostic(
              storage,
              req.url.startsWith("/api/") ? "api" : "web",
              res.statusCode < 400 ? "ok" : "error",
              performance.now() - started,
            );
          } catch {}
        });
        res.setHeader("Referrer-Policy", "no-referrer");
        res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
        res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
        const authority = req.headers.host;
        const directAllowed = (
          remote ? [remote.hostname] : ["127.0.0.1", "[::1]", "localhost"]
        ).map((name) => name + ":" + port);
        const fromLoopback = [
          "127.0.0.1",
          "::1",
          "::ffff:127.0.0.1",
        ].includes(req.socket.remoteAddress);
        const localAllowed =
          !remote && fromLoopback
            ? effectiveLocalHosts.flatMap((name) => [
                name,
                name + ":443",
                name + ":80",
                name + ":" + port,
              ])
            : [];
        const isDirect = directAllowed.includes(authority);
        const isLocalHost = localAllowed.includes(authority?.toLowerCase());
        const expectedScheme = remote
          ? "https://"
          : isLocalHost && req.headers["x-forwarded-proto"] === "https"
            ? "https://"
            : "http://";
        const origin = req.headers.origin;
        const read = ["GET", "HEAD"].includes(req.method);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
        );
        if (
          (!isDirect && !isLocalHost) ||
          ((!read || origin !== undefined) &&
            origin !== expectedScheme + authority) ||
          req.headers["sec-fetch-site"] === "cross-site"
        ) {
          return res.writeHead(403).end();
        }
        try {
          if (authorize && !(await authorize(req, res))) return;
          const path = req.url.split("?")[0];
          const limited =
            pages.includes(path.slice(1)) || path.startsWith("/api/");
          if (
            (!read && readOnly) ||
            (viewer &&
              limited &&
              ![
                "/today",
                "/calendar",
                "/api/access",
                "/api/tasks",
                "/api/events",
              ].includes(path))
          ) {
            return res
              .writeHead(403, { "Content-Type": "text/html" })
              .end(
                '<title>Forbidden</title><main><h1>Access required</h1><a href="/today">Back to Today</a> · <a href="/access">View settings</a></main>',
              );
          }
          if (path === "/access")
            return res
              .writeHead(200, { "Content-Type": "text/html" })
              .end(
                "<title>Access settings</title><main><h1>Access settings</h1><p>" +
                  (viewer
                    ? "Limited viewer"
                    : readOnly
                      ? "Read only"
                      : "Workspace owner") +
                  '</p><a href="/today">Back to Today</a></main>',
              );
          if (req.url === "/api/access")
            return res
              .writeHead(200, { "Content-Type": "application/json" })
              .end(JSON.stringify({ readOnly, viewer, remote: !!remote }));
          await route(req, res, db, { remote: !!remote, readOnly, viewer });
        } catch {
          if (!res.headersSent) res.writeHead(500);
          res.end();
        }
      });
      servers.push(server);
      server.listen(port, address);
      await once(server, "listening");
      port = server.address().port;
    }
    const timer = readOnly
      ? null
      : setInterval(async () => {
          if (ticking) return;
          ticking = true;
          try {
            await tick(db);
          } catch {
            console.error("Local work queue unavailable");
          } finally {
            ticking = false;
          }
        }, 1000);
    const maintenance = readOnly
      ? null
      : setInterval(async () => {
          if (maintaining) return;
          maintaining = true;
          try {
            await maintain(db);
          } catch {
            console.error("Check local backup settings");
          } finally {
            maintaining = false;
          }
        }, 60000);
    return {
      port,
      close: () => {
        clearInterval(maintenance);
        clearInterval(timer);
        return close();
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}
