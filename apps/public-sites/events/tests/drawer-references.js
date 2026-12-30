import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const viewport = { width: 390, height: 844 };

export async function drawerDifferences(full, visible) {
  const page = sharp(full);
  const screen = sharp(visible);
  const a = await page.metadata();
  const b = await screen.metadata();
  assert.ok(a.width === viewport.width && a.height >= viewport.height &&
    b.width === viewport.width && b.height === viewport.height, "Unexpected drawer dimensions");
  const rgba = image => image.toColourspace("srgb").ensureAlpha().raw().toBuffer();
  const x = await rgba(page.extract({ left: 0, top: 0, ...viewport }));
  const y = await rgba(screen);
  let count = 0;
  for (let i = 0; i < x.length; i += 4) {
    if (x.readUInt32LE(i) !== y.readUInt32LE(i)) count++;
  }
  return count;
}

export async function checkDrawerArchive(root) {
  const manifest = JSON.parse(await readFile(join(root, "frozen.json"), "utf8"));
  async function load(id) {
    const bytes = await readFile(join(root, "references", "matched-reference-renders", id + ".png"));
    const entry = manifest[id];
    assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.refHash, id + " SHA-256");
    const { width, height } = await sharp(bytes).metadata();
    assert.deepEqual([width, height], entry.after.targetSize, id + " dimensions");
    return bytes;
  }
  const differences = {};
  for (const theme of ["light", "dark"]) {
    differences[theme] = await drawerDifferences(
      await load("home-mobile-drawer-open-" + theme),
      await load("home-mobile-drawer-viewport-" + theme),
    );
  }
  assert.deepEqual(differences, { light: 0, dark: 0 }, "Conflicting drawer reference pixels");
}
