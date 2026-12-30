// Acceptance Test
// Traces to: L2-082, L2-083, L2-084, L2-085
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { createRequire } from "node:module";

const url = pathToFileURL("dist/spin/index.html").href;
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function open(t) {
  assert.ok(existsSync("dist/spin/index.html"), "missing Spin build");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage();
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  t.after(() => assert.deepEqual(errors, []));
  return p;
}
test("L2-082–085 simulator, interval boundary, pause and local result", async (t) => {
  const p = await open(t);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "bluetooth", {
      get() {
        throw Error("Unexpected Bluetooth");
      },
    }),
  );
  await p.clock.install();
  await p.goto(url + "?simulate");
  await click(p, "Ibiza Sunset Strip");
  await click(p, "Start ride");
  await p.clock.fastForward(151000);
  await p.getByText("Work", { exact: true }).waitFor();
  await click(p, "Pause");
  const time = await p.locator("time").innerText();
  await p.clock.runFor(60000);
  assert.equal(await p.locator("time").innerText(), time);
  await click(p, "Resume");
  await click(p, "Finish");
  await p.getByText("Class Done").waitFor();
  const record = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("spin.record")),
  );
  assert.equal(record.rides, 1);
  assert.ok(record.best > 32 && record.last === record.best);
  await click(p, "Ride again");
  await click(p, "Use simulator");
  await click(p, "Start ride");
  await click(p, "Finish");
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("spin.record")).best,
    ),
    record.best,
  );
});
test("L2-082 Connect Bike uses one serif for both headline lines", async (t) => {
  const p = await open(t);
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [390, 768, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      await p.goto(url);
      const heading = p.getByRole("heading", { name: "Ride into sunset." });
      const typography = await heading.evaluate((element) => {
        const title = getComputedStyle(element);
        const accent = getComputedStyle(element.querySelector("em"));
        return [
          title.fontFamily,
          title.fontWeight,
          accent.fontFamily,
          accent.fontStyle,
          accent.display,
        ];
      });
      assert.deepEqual(typography, ["serif", "400", "serif", "italic", "block"]);
    }
  }
});
test("L2-083 and L2-085 use the approved class and result typography", async (t) => {
  const p = await open(t);
  await p.setViewportSize({ width: 1280, height: 900 });
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await p.goto(url);
    await click(p, "Use simulator");
    const classTitle = p.getByRole("heading", { name: "Intervals to the Beat" });
    const typography = await classTitle.evaluate(async (element) => {
      await document.fonts.ready;
      const text = document.createRange();
      text.selectNodeContents(element);
      return {
        family: getComputedStyle(element).fontFamily,
        lines: text.getClientRects().length,
        interfaceFamily: getComputedStyle(element.closest("main")).fontFamily,
      };
    });
    assert.deepEqual(typography, {
      family: "serif",
      lines: 1,
      interfaceFamily: "Arial, sans-serif",
    });
    await click(p, "Start ride");
    await click(p, "Finish");
    const result = p.getByRole("heading", { level: 2, name: /^\d+ kJ$/ });
    assert.equal(await result.evaluate((el) => getComputedStyle(el).fontFamily), "serif");
  }
});
test("L2-082–085 monospace metadata matches the approved Spin frame", async (t) => {
  const p = await open(t);
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [390, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      await p.goto(url);
      const homeMono = await p.evaluate(async () => {
        await document.fonts.ready;
        return [
          getComputedStyle(document.querySelector("header small")).fontFamily,
          getComputedStyle(document.querySelector(".step small")).fontFamily,
          getComputedStyle(document.querySelector(".poster span")).fontFamily,
        ];
      });
      assert.deepEqual(homeMono, ["monospace", "monospace", "monospace"]);
    }
  }
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await p.goto(url);
  await click(p, "Use simulator");
  await click(p, "Start ride");
  const rideMono = await p.evaluate(() => [
    getComputedStyle(document.querySelector(".cue")).fontFamily,
    getComputedStyle(document.querySelector("time")).fontFamily,
    getComputedStyle(document.querySelector(".metrics")).fontFamily,
  ]);
  assert.deepEqual(rideMono, ["monospace", "monospace", "monospace"]);
});
test("L2-083 and L2-084 file input button and intensity slider match approved layout", async (t) => {
  const p = await open(t);
  for (const colorScheme of ["light", "dark"]) {
    await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const [width, height] of [
      [390, 844],
      [1280, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(url);
      await click(p, "Use simulator");
      const controls = await p.evaluate(() => {
        const fileInput = document.querySelector(".file input");
        const sliderInput = document.querySelector(".slider input");
        const sliderStyle = getComputedStyle(sliderInput);
        return {
          fileHeight: Math.round(fileInput.getBoundingClientRect().height),
          sliderMargins: [
            sliderStyle.marginTop,
            sliderStyle.marginRight,
            sliderStyle.marginBottom,
            sliderStyle.marginLeft,
          ],
        };
      });
      assert.deepEqual(controls, {
        fileHeight: 41,
        sliderMargins: ["0px", "0px", "0px", "0px"],
      });
    }
  }
  await click(p, "Start ride");
  const rideSliderMargins = await p.evaluate(() => {
    const s = getComputedStyle(document.querySelector(".slider input"));
    return [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft];
  });
  assert.deepEqual(rideSliderMargins, ["0px", "0px", "0px", "0px"]);
});
test("L2-082–085 responsive mock and app", async (t) => {
  const p = await open(t);
  for (const colorScheme of ["dark", "light"])
    for (const width of [390, 1366]) {
      await p.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await p.setViewportSize({ width, height: 850 });
      const fits = async () =>
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      await p.goto(pathToFileURL("apps/public-sites/spin/docs/mocks/index.html").href);
      await fits();
      await p.goto(url);
      await fits();
      await p.getByRole("button", { name: "Use simulator" }).press("Enter");
      await p.getByText("The Class", { exact: true }).waitFor();
      await fits();
      await click(p, "Start ride");
      await fits();
      await click(p, "Finish");
      await fits();
    }
});
test("L2-082–084 signed metrics, truncation, range and class", () => {
  const result = buildSync({
    entryPoints: ["apps/public-sites/spin/src/index.tsx"],
    bundle: true,
    platform: "node",
    packages: "external",
    write: false,
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", result.outputFiles[0].text)(
    mod,
    mod.exports,
    createRequire(import.meta.url),
  );
  const { decode, plan, mapLevel, estimate, scale } = mod.exports;
  const frame = Uint8Array.of(
    126,
    0,
    196,
    9,
    0,
    0,
    160,
    0,
    0,
    0,
    1,
    2,
    3,
    0,
    0,
    254,
    255,
  );
  assert.deepEqual(decode(new DataView(frame.buffer)), {
    speed: 25,
    cadence: 80,
    power: -2,
  });
  for (let n = 0; n < frame.length; n++)
    assert.equal(decode(new DataView(frame.buffer, 0, n)), null);
  assert.equal(mapLevel(17, -20, 290, 10), 140);
  assert.equal(plan.length, 33);
  assert.equal(plan.filter((s) => s.kind === "work").length, 17);
  assert.equal(plan.at(-1).end, 1200);
  assert.equal(estimate(80, 14), 218);
  assert.equal(scale(24, 10), 32);
});
test("L2-082/084 FTMS control, link loss, reconnect and release", async (t) => {
  const p = await open(t);
  await p.addInitScript(() => {
    const device = new EventTarget();
    const data = new EventTarget(),
      point = new EventTarget();
    window.writes = [];
    const view = (...bytes) => new DataView(Uint8Array.of(...bytes).buffer);
    point.startNotifications = async () => {};
    point.writeValueWithResponse = async (bytes) => {
      window.writes.push([...bytes]);
      point.value = view(128, bytes[0], 1);
      point.dispatchEvent(new Event("characteristicvaluechanged"));
    };
    data.startNotifications = async () => {
      data.value = view(68, 0, 196, 9, 160, 0, 200, 0);
      data.dispatchEvent(new Event("characteristicvaluechanged"));
    };
    device.gatt = {
      connect: async () => {
        device.gatt.connected = true;
        return device.gatt;
      },
      disconnect: () => {
        device.gatt.connected = false;
        device.dispatchEvent(new Event("gattserverdisconnected"));
      },
      getPrimaryService: async (uuid) => {
        if (uuid !== "00001826-0000-1000-8000-00805f9b34fb") throw Error();
        return {
          getCharacteristic: async (id) =>
            ({
              0x2ad2: data,
              0x2ad9: point,
              0x2ad6: { readValue: async () => view(10, 0, 64, 1, 10, 0) },
            })[id],
        };
      },
    };
    window.drop = () => device.gatt.disconnect();
    Object.defineProperty(navigator, "bluetooth", {
      value: { requestDevice: async () => device },
    });
  });
  await p.clock.install();
  await p.goto(url);
  await click(p, "Pair bike");
  await click(p, "Start ride");
  await p.clock.runFor(3000);
  const writes = () => p.evaluate(() => window.writes);
  assert.deepEqual(await writes(), [[0], [4, 140, 0]]);
  await p.getByText("200", { exact: true }).waitFor();
  await click(p, "Pause");
  await p.getByRole("slider").press("ArrowRight");
  await p.clock.runFor(2000);
  assert.equal((await writes()).length, 2);
  await click(p, "Resume");
  await p.evaluate(() => window.drop());
  const frozen = await p.locator("time").innerText();
  await p.clock.runFor(10000);
  assert.equal(await p.locator("time").innerText(), frozen);
  await click(p, "Reconnect");
  await p.getByText("Pause", { exact: true }).waitFor();
  assert.deepEqual((await writes()).slice(-2), [[0], [4, 150, 0]]);
  await click(p, "Finish");
  await p.clock.runFor(1500);
  await p.getByText("Class Done").waitFor();
  assert.deepEqual(
    (await writes()).slice(-11),
    Array.from({ length: 11 }, (_, i) => [4, 140 - i * 10, 0]),
  );
});
test("L2-083–085 local media lifecycle, full ride, corrupt storage", async (t) => {
  const p = await open(t);
  await p.clock.install();
  await p.goto(url + "?simulate");
  await p.evaluate(() => {
    localStorage.setItem("spin.record", "broken");
    window.revoked = [];
    const revoke = URL.revokeObjectURL;
    URL.revokeObjectURL = (url) => {
      revoked.push(url);
      revoke(url);
    };
    window.actions = [];
    HTMLMediaElement.prototype.play = async function () {
      actions.push(this.tagName);
    };
    HTMLMediaElement.prototype.pause = function () {
      actions.push("pause");
    };
  });
  const file = p.locator("input[type=file]");
  await file.setInputFiles({
    name: "local.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.alloc(4),
  });
  await click(p, "Ibiza Sunset Strip");
  await file.setInputFiles({
    name: "local.wav",
    mimeType: "audio/wav",
    buffer: Buffer.alloc(4),
  });
  await click(p, "Start ride");
  await click(p, "Pause");
  await click(p, "Resume");
  await p.clock.fastForward(1201000);
  await p.getByText("Class Done").waitFor();
  await p.getByText("Result could not be saved locally").waitFor();
  assert.equal(await p.evaluate(() => revoked.length), 2);
  assert.ok(
    await p.evaluate(
      () =>
        actions.join().includes("AUDIO,pause") &&
        actions.filter((a) => a === "AUDIO").length === 2,
    ),
  );
});

test("L2-082–085 accessible ride screens", async (t) => {
  const p = await open(t);
  await p.goto(url);
  await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = [];
  for (const action of [null, "Use simulator", "Start ride", "Finish"]) {
    if (action) await click(p, action);
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      violations.push(
        ...(await p.evaluate(async () =>
          (
            await axe.run({
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
              },
            })
          ).violations.map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]),
        )),
      );
    }
  }
  assert.deepEqual(violations, []);
});

test("L2-085: spin delivers readable HTML before hydration with blob media CSP and WCAG AA", async (t) => {
  const headers = readFileSync("dist/spin/_headers", "utf8");
  assert.match(headers, /connect-src 'none'/);
  assert.match(headers, /form-action 'none'/);
  assert.ok(headers.includes("media-src 'self' blob:"));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const noJs = await browser.newPage({ javaScriptEnabled: false });
  await noJs.goto(pathToFileURL("dist/spin/index.html").href);
  assert.ok(await noJs.locator("main#main").isVisible());
  assert.ok((await noJs.locator("main").innerText()).trim());
  assert.ok(await noJs.evaluate(() => document.querySelector('meta[name="description"]')?.content?.trim()));
  await noJs.close();

  const p = await browser.newPage();
  const violations = new Set();
  for (const screen of readdirSync("dist/spin").filter((n) => n.endsWith(".html") && n !== "index.html")) {
    await p.goto(pathToFileURL("dist/spin/" + screen).href);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const colorScheme of ["light", "dark"]) {
      await p.emulateMedia({ colorScheme });
      const res = await p.evaluate(async () =>
        (await axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }))
          .violations.map((v) => v.id + " " + v.nodes[0].target + " " + v.nodes[0].failureSummary.slice(0, 120))
      );
      for (const e of res) violations.add("spin " + colorScheme + " " + screen + " " + e);
    }
  }
  assert.equal([...violations].join("\n"), "");
});
