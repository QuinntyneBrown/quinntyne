import { readFileSync } from "node:fs";
import { api } from "./data.js";
import { pages } from "../frontend/pages.js";

const files = new Map();
function asset(path, source, type) {
  files.set(path, {
    type,
    body: readFileSync(new URL("../" + source, import.meta.url)),
  });
}
for (const page of pages)
  asset("/" + page, "frontend/index.html", "text/html; charset=utf-8");
for (const name of [
  "pages",
  "app",
  "feedback",
  "records",
  "calendar",
  "search",
  "forms",
  "family",
  "life",
  "studio",
  "business",
  "activity",
  "settings",
  "repositories",
  "issues",
  "library",
  "photos",
  "sites",
  "publish",
  "bots",
  "jobs",
  "meetings",
  "focus",
  "connection",
  "today",
])
  asset("/" + name + ".js", "frontend/" + name + ".js", "text/javascript");
asset("/published.css", "frontend/published.css", "text/css");
asset("/workspace.css", "frontend/workspace.css", "text/css");
asset(
  "/components.css",
  "frontend/projects/components/components.css",
  "text/css",
);
asset("/tokens/tokens.css", "docs/design-system/tokens/tokens.css", "text/css");
for (const name of [
  "dm-sans-latin-wght-normal",
  "dm-serif-display-latin-400-normal",
]) {
  const path = "/assets/" + name + ".woff2";
  asset(path, "docs/design-system" + path, "font/woff2");
}
export async function route(req, res, db, access) {
  const path = req.url.split("?")[0];
  if (path.startsWith("/api/")) return api(req, res, db, path);
  if (path === "/") return res.writeHead(302, { location: "/today" }).end();
  const file = files.get(path);
  if (file?.type.startsWith("text/html") && req.method === "GET")
    return res
      .writeHead(200, { "Content-Type": file.type })
      .end(
        file.body
          .toString()
          .replace(
            "<body>",
            "<body data-access='" + JSON.stringify(access) + "'>",
          ),
      );
  if (file && ["GET", "HEAD"].includes(req.method))
    return res.writeHead(200, { "Content-Type": file.type }).end(file.body);
  res.writeHead(404).end();
}
