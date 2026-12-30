// Acceptance Test
// Traces to: L2-012
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";

test("project metadata failure leaves the path available, retry opens read-only PRs", async (t) => {
  const p = await browser(t);
  await p.evaluate(async (path) => {
    const { request } = await import("/records.js");
    await request("roots", "POST", { path });
    await request("roots/1", "POST", {});
    await request("repositories", "POST", {
      name: "Example",
      path,
      visibility: "Public",
      url: "https://github.com/example/repo",
    });
  }, process.cwd());
  await p.goto("/project");
  await p.getByRole("button", { name: "Pull requests" }).click();
  await p.route("**/api/github/1/pulls", (r) => r.abort(), { times: 1 });
  await p.getByText("Load from GitHub").click();
  await p.getByText("Retry").waitFor();
  await p.getByText(process.cwd(), { exact: true }).waitFor();
  await p.route("**/api/github/1/pulls", (r) =>
    r.fulfill({
      json: [247, 244, 19].map((number) => ({
        number,
        title: "Change",
        body: "Details",
      })),
    }),
  );
  await p.getByText("Retry").click();
  for (const n of [247, 244, 19]) {
    await p.getByText("#" + n + " Change").click();
    const dialog = p.getByRole("dialog");
    await dialog.getByText("Details").waitFor();
    assert.equal(await dialog.locator("input,textarea").count(), 0);
    await p.keyboard.press("Escape");
  }
});
