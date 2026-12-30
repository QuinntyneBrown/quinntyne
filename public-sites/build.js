import sharp from "sharp";
import { readdirSync } from "node:fs";
import { build } from "esbuild";
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import { renderToString } from "react-dom/server";

const require = createRequire(import.meta.url);
const descriptions = {
  coaching:
    "Explore coaching for aspiring software developers and product engineers and prepare a mentoring inquiry.",
  marketplace:
    "Browse new and used items priced in Canadian dollars and contact the seller to arrange payment and pickup.",
  spin: "Ride a 20-minute interval class with a Bluetooth bike or simulator and track your personal best on this device.",
  events:
    "Discover curated Toronto events by date, category and price, save favourites and book directly with organizers.",
};
mkdirSync("dist/fonts", { recursive: true });
mkdirSync("dist/images", { recursive: true });
for (const file of readdirSync("public-sites/images").filter((name) =>
  name.endsWith(".jpg"),
)) {
  const image = sharp("public-sites/images/" + file).rotate();
  for (const width of [400, 960, 2000]) {
    const dest = "dist/images/" + file.replace(".jpg", "-" + width + ".webp");
    await image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(dest);
  }
}
for (const [name, source] of Object.entries({
  display: "docs/design-system/assets/dm-serif-display-latin-400-normal.woff2",
  sans: "docs/design-system/assets/dm-sans-latin-wght-normal.woff2",
  serif:
    "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
  italic:
    "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
  mono: "node_modules/@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2",
}))
  copyFileSync(source, "dist/fonts/" + name + ".woff2");
for (const site of ["personal", "portfolio", ...Object.keys(descriptions)]) {
  const path = "dist/" + site;
  mkdirSync(path, { recursive: true });
  const shared = {
    bundle: true,
    define: { "process.env.NODE_ENV": '"production"' },
  };
  const app = "./public-sites/" + site + "/index.tsx";
  const ssr = await build({
    ...shared,
    entryPoints: [app],
    platform: "node",
    packages: "external",
    write: false,
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", ssr.outputFiles[0].text)(
    mod,
    mod.exports,
    require,
  );
  const { default: Component, pages } = mod.exports;
  await build({
    ...shared,
    minify: true,
    stdin: {
      contents:
        "import React from 'react';import {hydrateRoot} from 'react-dom/client';import App from '" +
        app +
        "';hydrateRoot(document.getElementById('root'),<App start={document.body.dataset.start}/>)",
      loader: "tsx",
      resolveDir: process.cwd(),
    },
    outfile: path + "/site.js",
  });
  writeFileSync(
    path + "/site.css",
    ["shared/base", site + "/index", "shared/theme"]
      .map((f) => readFileSync("public-sites/" + f + ".css", "utf8"))
      .join("\n"),
  );
  writeFileSync(
    path + "/_headers",
    `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'${site === "spin" ? "; media-src 'self' blob:" : ""}
`,
  );
  if (site === "personal") copyFileSync(path + "/_headers", "dist/_headers");
  for (const [key, value] of Object.entries(pages)) {
    const [name, start] = site === "personal" ? [value, key] : [key, value];
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Quinntyne Brown · ' +
      site +
      " · " +
      name +
      "</title>" +
      (descriptions[site]
        ? `<meta name="description" content="${descriptions[site]}">`
        : "") +
      '<link rel="stylesheet" href="./site.css"><body data-start="' +
      start +
      '"><a class="skip-link" href="#main">Skip to content</a><div id="root">' +
      renderToString(React.createElement(Component, { start })) +
      '</div><script src="./site.js"></script></body></html>';
    writeFileSync(path + "/" + name + ".html", html);
    if (name === "home") writeFileSync(path + "/index.html", html);
  }
}
