import { createServer } from "node:http";
import { createServer as secureServer } from "node:https";
import { authenticate } from "./remote.js";
import { pages } from "../frontend/pages.js";
import { once } from "node:events";
import { open } from "./data.js";
import { route } from "./routes.js";
import { tick } from "./jobs.js";
import { maintain, diagnostic } from "./settings.js";
import { databaseFile } from "./backup.js";

export async function start(
  port = 4280,
  file = ":memory:",
  { readOnly = false, viewer = false, remote } = {},
) {
  readOnly = readOnly || viewer;
  const authorize = remote && authenticate(remote);
  const db = open(file);
  const storage = databaseFile(db);
  const servers = [];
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
        const allowed = (
          remote ? [remote.hostname] : ["127.0.0.1", "[::1]", "localhost"]
        ).map((name) => name + ":" + port);
        const origin = req.headers.origin;
        const read = ["GET", "HEAD"].includes(req.method);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader(
          "Content-Security-Policy",
          "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
        );
        if (
          !allowed.includes(authority) ||
          ((!read || origin !== undefined) &&
            origin !== (remote ? "https://" : "http://") + authority) ||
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
      : setInterval(() => {
          try {
            tick(db);
          } catch {
            console.error("Local work queue unavailable");
          }
        }, 1000);
    const maintenance = readOnly
      ? null
      : setInterval(() => {
          try {
            maintain(db);
          } catch {
            console.error("Check local backup settings");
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
