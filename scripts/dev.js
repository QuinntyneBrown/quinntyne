import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  buildSites,
  discoverSites,
  readSiteConfig,
} from "./build-public-sites.js";
import { start as startWorkspaceServer } from "../apps/workspace/server/host.js";
import { DEFAULT_DATABASE_URL } from "../apps/workspace/server/db.js";

function computeDefaultPorts() {
  const ports = { workspace: 4280, sites: 4281 };
  let nextPort = 4282;
  for (const slug of discoverSites()) {
    const config = readSiteConfig(slug);
    if (Number.isInteger(config.devPort)) {
      ports[slug] = config.devPort;
    } else {
      while (Object.values(ports).includes(nextPort)) nextPort++;
      ports[slug] = nextPort++;
    }
  }
  return ports;
}

export const SITES = discoverSites();
export const DEFAULT_PORTS = computeDefaultPorts();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

const DEFAULT_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};

const WORKSPACE_REQUIRED_ASSETS = [
  "apps/workspace/frontend/index.html",
  "apps/workspace/frontend/workspace.css",
  "apps/workspace/frontend/projects/components/components.css",
  "apps/workspace/docs/design-system/tokens/tokens.css",
  "apps/workspace/docs/design-system/assets/dm-sans-latin-wght-normal.woff2",
  "apps/workspace/docs/design-system/assets/dm-serif-display-latin-400-normal.woff2",
];

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${value}`);
  }
  return port;
}

function optionValue(args, flag) {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }
  return value;
}

export function buildWorkspace() {
  for (const dir of ["apps/workspace/server", "apps/workspace/frontend"]) {
    const jsFiles = readdirSync(dir)
      .filter((name) => name.endsWith(".js"))
      .sort();
    for (const file of jsFiles) {
      const fullPath = join(dir, file);
      const check = spawnSync(process.execPath, ["--check", fullPath], {
        encoding: "utf8",
      });
      if (check.status !== 0) {
        throw new Error(
          `Syntax check failed for ${fullPath}:\n${check.stderr || check.stdout}`,
        );
      }
    }
  }
  for (const asset of WORKSPACE_REQUIRED_ASSETS) {
    if (!existsSync(asset)) {
      throw new Error(`Missing required workspace asset: ${asset}`);
    }
  }
}

export async function buildAll() {
  buildWorkspace();
  await buildSites(discoverSites());
}

export function parseHeadersFile(filePath) {
  if (!existsSync(filePath)) return { ...DEFAULT_SECURITY_HEADERS };
  const headers = {};
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line === "/*") continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    if (key && value) headers[key] = value;
  }
  return { ...DEFAULT_SECURITY_HEADERS, ...headers };
}

function renderHubHtml(sites) {
  const items = sites
    .map((site) => `<li><a href="/${site}/">${site}</a></li>`)
    .join("\n      ");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Quinntyne Public Sites</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1.5rem; line-height: 1.6; color: #18181b; }
    h1 { font-size: 1.75rem; margin-bottom: 1rem; }
    ul { list-style: none; padding: 0; display: grid; gap: 0.75rem; }
    a { display: block; padding: 0.75rem 1rem; border: 1px solid #d4d4d8; border-radius: 0.5rem; color: #18181b; text-decoration: none; text-transform: capitalize; }
    a:hover, a:focus-visible { border-color: #18181b; background: #f4f4f5; }
  </style>
</head>
<body>
  <main id="main">
    <h1>Quinntyne Public Sites</h1>
    <ul>
      ${items}
    </ul>
  </main>
</body>
</html>`;
}

function applyHeaders(res, headers) {
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }
}

export async function serveSites({
  sites = discoverSites(),
  port = DEFAULT_PORTS.sites,
  build = true,
} = {}) {
  const available = discoverSites();
  const allowedSites = [...new Set(sites)];
  if (!allowedSites.length) {
    throw new Error(`No sites specified. Valid sites: ${available.join(", ")}`);
  }
  const invalid = allowedSites.filter((site) => !available.includes(site));
  if (invalid.length) {
    throw new Error(
      `Unknown site(s): ${invalid.join(", ")}. Valid sites: ${available.join(", ")}`,
    );
  }

  if (build) {
    await buildSites(allowedSites);
  }

  const distRoot = resolve("dist");
  const isSingleSite = allowedSites.length === 1;
  const siteHeaders = new Map(
    allowedSites.map((site) => [
      site,
      parseHeadersFile(join(distRoot, site, "_headers")),
    ]),
  );

  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(405).end();
    }

    const rawUrl = (req.url || "/").split("?")[0];
    let pathname;
    try {
      pathname = decodeURIComponent(rawUrl);
    } catch {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(400).end();
    }

    if (pathname.includes("\0") || pathname.includes("\\")) {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(403).end();
    }

    const segments = pathname.split("/");
    if (segments.includes("..")) {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(403).end();
    }

    if (pathname === "/") {
      if (isSingleSite) {
        applyHeaders(res, siteHeaders.get(allowedSites[0]));
        return res
          .writeHead(302, { Location: `/${allowedSites[0]}/` })
          .end();
      }
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      const html = renderHubHtml(allowedSites);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(req.method === "HEAD" ? undefined : html);
    }

    const topSegment = segments[1];
    if (allowedSites.includes(topSegment) && pathname === `/${topSegment}`) {
      applyHeaders(res, siteHeaders.get(topSegment));
      return res.writeHead(302, { Location: `/${topSegment}/` }).end();
    }

    if (!allowedSites.includes(topSegment)) {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(404).end();
    }

    if (segments.at(-1) === "_headers") {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(404).end();
    }

    const relative = pathname.replace(/^\/+/, "");
    let filePath = resolve(distRoot, relative);
    if (filePath !== distRoot && !filePath.startsWith(distRoot + sep)) {
      applyHeaders(res, DEFAULT_SECURITY_HEADERS);
      return res.writeHead(403).end();
    }

    if (pathname.endsWith("/")) {
      filePath = join(filePath, "index.html");
      if (!filePath.startsWith(distRoot + sep)) {
        applyHeaders(res, DEFAULT_SECURITY_HEADERS);
        return res.writeHead(403).end();
      }
    }

    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      applyHeaders(
        res,
        siteHeaders.get(topSegment) ?? DEFAULT_SECURITY_HEADERS,
      );
      return res.writeHead(404).end();
    }

    const ext = extname(filePath).toLowerCase();
    applyHeaders(res, siteHeaders.get(topSegment) ?? DEFAULT_SECURITY_HEADERS);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    if (req.method === "HEAD") return res.end();
    return res.end(readFileSync(filePath));
  });

  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  const boundPort = server.address().port;
  const url = `http://127.0.0.1:${boundPort}/${isSingleSite ? `${allowedSites[0]}/` : ""}`;
  const urls = Object.fromEntries(
    allowedSites.map((site) => [site, `http://127.0.0.1:${boundPort}/${site}/`]),
  );

  return {
    port: boundPort,
    url,
    urls,
    close: () => new Promise((resolveClose) => server.close(resolveClose)),
  };
}

export async function startAll({
  workspacePort = DEFAULT_PORTS.workspace,
  sitesPort = DEFAULT_PORTS.sites,
  dbFile,
  build = true,
} = {}) {
  const sitesList = discoverSites();
  if (build) {
    await buildAll();
  }

  let resolvedDb;
  if (dbFile === ":memory:") {
    resolvedDb = ":memory:";
  } else if (dbFile) {
    resolvedDb = dbFile;
  } else {
    resolvedDb = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
  }
  if (resolvedDb !== ":memory:") {
    const directory = process.env.LIFE_OS_DIR || join(homedir(), ".life-os");
    mkdirSync(directory, { recursive: true, mode: 0o700 });
  }

  const workspace = await startWorkspaceServer(workspacePort, resolvedDb);
  let sites;
  try {
    sites = await serveSites({
      sites: sitesList,
      port: sitesPort,
      build: false,
    });
  } catch (error) {
    await workspace.close();
    throw error;
  }

  return {
    workspace: {
      port: workspace.port,
      url: `http://127.0.0.1:${workspace.port}/today`,
      close: workspace.close,
    },
    sites,
    close: async () => {
      await Promise.allSettled([sites.close(), workspace.close()]);
    },
  };
}

async function runCli(args) {
  const [command, target] = args;
  const noBuild = args.includes("--no-build");
  const sitesList = discoverSites();
  const ports = computeDefaultPorts();

  if (command === "build") {
    if (target === "workspace") {
      buildWorkspace();
      console.log("Workspace build check passed.");
      return;
    }
    if (target === "all") {
      await buildAll();
      console.log(`Built workspace and ${sitesList.length} public sites.`);
      return;
    }
    throw new Error(`Unknown build target: ${target}. Use 'workspace' or 'all'.`);
  }

  if (command === "start") {
    if (target === "all") {
      const workspacePort =
        optionValue(args, "--workspace-port") !== undefined
          ? parsePort(optionValue(args, "--workspace-port"))
          : ports.workspace;
      const sitesPort =
        optionValue(args, "--sites-port") !== undefined
          ? parsePort(optionValue(args, "--sites-port"))
          : ports.sites;
      const dbFile = optionValue(args, "--db");

      const running = await startAll({
        workspacePort,
        sitesPort,
        dbFile,
        build: !noBuild,
      });

      let closing = false;
      const shutdown = async () => {
        if (closing) return;
        closing = true;
        await running.close();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);

      console.log(`Life OS workspace: ${running.workspace.url}`);
      console.log(`Public sites hub:  ${running.sites.url}`);
      for (const [site, siteUrl] of Object.entries(running.sites.urls)) {
        console.log(`  - ${site.padEnd(12)} ${siteUrl}`);
      }
      return;
    }

    if (target === "sites") {
      const rawPort = optionValue(args, "--port") ?? process.env.PORT;
      const port = rawPort !== undefined ? parsePort(rawPort) : ports.sites;
      const server = await serveSites({ sites: sitesList, port, build: !noBuild });

      let closing = false;
      const shutdown = async () => {
        if (closing) return;
        closing = true;
        await server.close();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);

      console.log(`Public sites hub: ${server.url}`);
      for (const [site, siteUrl] of Object.entries(server.urls)) {
        console.log(`  - ${site.padEnd(12)} ${siteUrl}`);
      }
      return;
    }

    if (sitesList.includes(target)) {
      const rawPort = optionValue(args, "--port") ?? process.env.PORT;
      const port = rawPort !== undefined ? parsePort(rawPort) : ports[target];
      const server = await serveSites({ sites: [target], port, build: !noBuild });

      let closing = false;
      const shutdown = async () => {
        if (closing) return;
        closing = true;
        await server.close();
        process.exit(0);
      };
      process.on("SIGINT", shutdown);
      process.on("SIGTERM", shutdown);

      console.log(`${target} running at ${server.url}`);
      return;
    }

    throw new Error(
      `Unknown start target: ${target}. Valid targets: ${[...sitesList, "sites", "all"].join(", ")}`,
    );
  }

  throw new Error("Usage: node scripts/dev.js <build|start> <target>");
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isEntrypoint) {
  try {
    await runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
