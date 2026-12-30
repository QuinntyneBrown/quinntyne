// Acceptance Test
// Traces to: L2-011, L2-012, L2-062
import test from "node:test";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";
import { join } from "node:path";

test("register an approved repository, star it and change only its path", async (t) => {
  const p = await browser(t);
  await p.evaluate(async (path) => {
    const { request } = await import("/records.js");
    const root = await request("roots", "POST", { path });
    await request("roots/" + root.id, "POST", {});
  }, process.cwd());
  await p.goto("/repositories");
  await p.getByText("Add repository").click();
  await p.getByLabel("Repository name").fill("Life OS");
  await p.getByLabel("Local folder").fill(process.cwd());
  const visibility = p.getByLabel("Repository visibility");
  await visibility.selectOption("Public");
  await p.getByText("Save", { exact: true }).click();
  await p.getByText("Enter a value for github url.").waitFor();
  await visibility.selectOption("Local only");
  await p.getByText("Save", { exact: true }).click();
  await p.getByText("Repository added").waitFor();
  await p.getByText("Starred", { exact: true }).click();
  await p.getByText("Clear filter").click();
  await p.getByText("Star", { exact: true }).click();
  await p.getByText("Unstar").waitFor();
  await p.getByText("Life OS", { exact: true }).click();
  const path = join(process.cwd(), "docs");
  await submit(p, "Local folder", { "Working directory": path });
  await p.getByText("Folder updated").waitFor();
  await p.reload();
  await p.getByText(path, { exact: true }).waitFor();
});
