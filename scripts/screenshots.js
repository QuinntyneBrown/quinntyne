import { spawn } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { discoverSites, readSiteConfig } from "./build-public-sites.js";
import { DEFAULT_PORTS, startAll } from "./dev.js";

const OUTPUT_DIR = "docs/screenshots";

const TARGETS = [
  {
    key: "workspace",
    title: "Life OS Workspace (`/today`)",
    buildCmd: "npm run build:workspace",
    startCmd: "npm run start:workspace",
    defaultUrl: `http://127.0.0.1:${DEFAULT_PORTS.workspace}/today`,
    url: (running) => running.workspace.url,
  },
  ...discoverSites().map((slug) => {
    const config = readSiteConfig(slug);
    return {
      key: slug,
      title: config.title || slug,
      buildCmd: `npm run build -- ${slug}`,
      startCmd: `node scripts/dev.js start ${slug}`,
      defaultUrl: `http://127.0.0.1:${DEFAULT_PORTS[slug]}/${slug}/`,
      url: (running) => running.sites.urls[slug],
    };
  }),
];

mkdirSync(OUTPUT_DIR, { recursive: true });

const running = await startAll({
  workspacePort: 0,
  sitesPort: 0,
  dbFile: ":memory:",
  build: true,
});

function runPlaywrightScreenshot(url, outPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "npx",
      [
        "--no-install",
        "playwright",
        "screenshot",
        "--browser",
        "chromium",
        "--viewport-size",
        "1280,800",
        "--wait-for-selector",
        "main",
        "--wait-for-timeout",
        "500",
        url,
        outPath,
      ],
      { stdio: "inherit" },
    );
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Playwright CLI screenshot failed (${code}) for ${url}`));
    });
  });
}

try {
  for (const target of TARGETS) {
    const outPath = join(OUTPUT_DIR, `${target.key}.png`);
    const url = target.url(running);
    console.log(`Capturing ${target.key} from ${url} -> ${outPath}`);
    await runPlaywrightScreenshot(url, outPath);
    if (!existsSync(outPath) || statSync(outPath).size === 0) {
      throw new Error(`Screenshot missing or empty: ${outPath}`);
    }
  }
} finally {
  await running.close();
}

const rows = TARGETS.map(
  (t) => `| ${t.title} | \`${t.buildCmd}\` | \`${t.startCmd}\` | \`${t.defaultUrl}\` | [${t.key}.png](${t.key}.png) |`,
).join("\n");

const sections = TARGETS.map(
  (t) => `## ${t.title}\n\n- Build: \`${t.buildCmd}\`\n- Start: \`${t.startCmd}\` (\`${t.defaultUrl}\`)\n\n![${t.title}](${t.key}.png)`,
).join("\n\n");

writeFileSync(
  join(OUTPUT_DIR, "README.md"),
  `# Browser screenshots

Generated with \`npm run screenshots\` using the Playwright CLI (\`npx --no-install playwright screenshot --browser chromium --viewport-size 1280,800\`) against live loopback servers built from this repository.

Run all sites together with \`npm run start:all\` (\`http://127.0.0.1:${DEFAULT_PORTS.workspace}/today\` and \`http://127.0.0.1:${DEFAULT_PORTS.sites}/\`).

| Site | Build | Start | Default URL | Screenshot |
|---|---|---|---|---|
${rows}

${sections}
`,
);

console.log(`Captured ${TARGETS.length} screenshots in ${OUTPUT_DIR}/`);
