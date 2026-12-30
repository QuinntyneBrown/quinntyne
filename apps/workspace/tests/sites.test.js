// Acceptance Test
// Traces to: L2-034, L2-035, L2-036, L2-037, L2-038, L2-039, L2-060
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { unzipSync, strFromU8 } from "fflate";

test("create, edit, preview, approve, export and restore a static draft", async (t) => {
  const p = await browser(t);
  await p.goto("/sites");
  await p.locator("main").getByText("New site").click();
  const host = p.getByLabel("Hostname");
  await host.fill("https://invalid.example");
  await p.getByText("Create site").click();
  await p
    .getByText("Enter a unique hostname without a protocol or path.")
    .waitFor();
  await host.fill("photos.example");
  await p.getByText("Create site").click();
  await p.getByText("Edit pages").click();
  const title = p.getByLabel("Public title");
  await title.fill("");
  await p.getByText("Save draft").click();
  await p.getByText("Enter a value for public title.").waitFor();
  await title.fill("My <photos>");
  await p.getByText("Save draft").click();
  await p.getByText("Draft saved on this device").waitFor();
  await p.getByText("Preview site").click();
  await p.getByText("Mobile", { exact: true }).click();
  await p
    .frameLocator("iframe")
    .getByText("My <photos>", { exact: true })
    .waitFor();
  await p.getByText("Review release").click();
  const build = p.getByText("Approve & build locally");
  await build.click();
  await p.getByText("Complete this check before building.").waitFor();
  for (const box of await p.getByRole("checkbox").all()) await box.check();
  await build.click();
  await p.getByText("Export static folder").click();
  await p.getByText("Static folder prepared · Nothing uploaded").waitFor();
  const archive = await p.request.get("/api/export/1");
  const files = unzipSync(await archive.body());
  assert.ok(strFromU8(files["index.html"]).includes("My &lt;photos&gt;"));
  assert.equal(Object.keys(files).filter((n) => n.endsWith(".html")).length, 5);
  await p.goto("/page-editor");
  await title.fill("New version");
  await p.getByText("Save draft").click();
  await p.getByText("Draft saved on this device").waitFor();
  await p.goto("/history");
  await p.getByText("Restore draft").click();
  await p.getByText("Confirm restore").click();
  await p.getByText("Draft restored").waitFor();
  await p.goto("/page-editor");
  assert.equal(await title.inputValue(), "My <photos>");
});
test("identical drafts produce identical archives and unlicensed assets block release", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("sites", "POST", {
      host: "test.example",
      template: "Personal",
    });
    for (let i = 0; i < 2; i++)
      await request("sites/1/build", "POST", {
        review: true,
        permissions: true,
        revision: 0,
      });
  });
  const a = await p.request.get("/api/export/1");
  const b = await p.request.get("/api/export/2");
  assert.deepEqual(await a.body(), await b.body());
  const { importPhotos } = await import("./photos.js");
  const photos = await importPhotos(p);
  const status = await p.evaluate(async (id) => {
    const { request } = await import("/records.js");
    await request("sites/1/edit", "POST", {
      index: 0,
      title: "Title",
      copy: "Public",
      frames: [id],
      revision: 0,
    });
    const response = await fetch("/api/sites/1/build", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review: true, permissions: true, revision: 1 }),
    });
    return [response.status, await response.json()];
  }, photos[0].id);
  assert.deepEqual(status, [403, { unverified: [photos[0].id] }]);
});
