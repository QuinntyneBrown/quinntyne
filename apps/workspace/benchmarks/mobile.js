// Run after npm run build. Synthetic lab samples, not field percentiles.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  if (
    !/^\/(portfolio|personal|fonts|images)\/[a-z0-9-]+\.[a-z0-9]+$/i.test(
      req.url,
    )
  )
    return res.writeHead(404).end();
  try {
    const data = readFileSync("dist" + req.url);
    res
      .writeHead(200, {
        "Content-Type": types[extname(req.url)],
        "Content-Encoding": "gzip",
      })
      .end(gzipSync(data));
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch();
try {
  for (const site of [
    "personal/index",
    "portfolio/index",
    "portfolio/lightbox",
  ]) {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const c = await p.context().newCDPSession(p);
    await c.send("Network.enable");
    await c.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 80,
      downloadThroughput: 500000,
      uploadThroughput: 200000,
      connectionType: "cellular4g",
    });
    await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.addInitScript(() => {
      window.metrics = { lcp: 0, cls: 0, interaction: 0, shifts: 0 };
      for (const type of [
        "largest-contentful-paint",
        "layout-shift",
        "event",
      ]) {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (type === "largest-contentful-paint") metrics.lcp = e.startTime;
            if (type === "layout-shift") {
              metrics.shifts += e.value;
              if (!e.hadRecentInput) metrics.cls += e.value;
            }
            if (type === "event" && e.interactionId)
              metrics.interaction = Math.max(metrics.interaction, e.duration);
          }
        }).observe({ type, buffered: true, durationThreshold: 16 });
      }
    });
    await p.goto(
      "http://127.0.0.1:" + server.address().port + "/" + site + ".html",
    );
    await p.waitForTimeout(500);
    await p.evaluate(() => (metrics.shifts = 0));
    if (site.endsWith("lightbox")) {
      await p.locator(".view-body").tap();
      await p.keyboard.press("ArrowRight");
    } else await p.locator("button:visible").first().tap();
    await p.waitForTimeout(600);
    console.log(site, await p.evaluate(() => metrics));
    await p.close();
  }
} finally {
  await browser.close();
  server.close();
}
