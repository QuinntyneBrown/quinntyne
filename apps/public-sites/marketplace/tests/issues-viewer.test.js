import assert from "node:assert/strict";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { applicationRoot, createServer } from "../tools/issues-viewer/server.mjs";

const firstIssue = "001-prepare.md";
const nextIssue = "002-review.md";

async function startViewer(t, root) {
  const server = createServer(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function createFixture(t) {
  const root = await mkdtemp(join(tmpdir(), "marketplace-issues-"));
  t.after(() => rm(root, { recursive: true }));
  const issues = join(root, "docs", "issues");
  await mkdir(issues, { recursive: true });
  await cp(join(applicationRoot, "tools", "issues-viewer"), join(root, "tools", "issues-viewer"), { recursive: true });
  await cp(join(applicationRoot, "docs", "design-system"), join(root, "docs", "design-system"), { recursive: true });
  const template = await readFile(join(applicationRoot, "docs", "issues", "TEMPLATE.md"), "utf8");
  await writeFile(join(issues, "TEMPLATE.md"), template);
  await writeFile(join(issues, "README.md"), "# Fixture backlog\n");
  return { root, issues, template };
}

async function addIssues({ issues, template }) {
  await writeFile(join(issues, "README.md"), `# Fixture backlog\n\n- [Prepare](${firstIssue})\n- [Review](${nextIssue})\n`);
  await writeFile(join(issues, firstIssue), template
    .replace("# NNN — Title", "# 001 — Prepare")
    .replace("Open", "Completed")
    .replaceAll("- [ ]", "- [x]"));
  await writeFile(join(issues, nextIssue), template
    .replace("# NNN — Title", "# 002 — Review")
    .replace("Dependencies — None", `Dependencies — [001 — Prepare](${firstIssue})`));
}

test("Marketplace viewer serves the local issue index and existing IDs", async (t) => {
  const url = await startViewer(t);
  const response = await fetch(url + "/api/issues");
  assert.equal(response.status, 200);
  const { issuesDir, issues } = await response.json();
  assert.equal(issuesDir, "docs/issues");
  const filenames = (await readdir(join(applicationRoot, issuesDir))).filter((file) => /^\d{3}-.*\.md$/.test(file));
  assert.deepEqual(issues.map((issue) => issue.filename), ["README.md", ...filenames.sort()]);
  assert.equal(issues.find((issue) => issue.number === "122").status, "completed");
  assert.equal(issues.find((issue) => issue.number === "133").status, "open");
  const index = issues[0].content;
  for (const file of filenames) assert.ok(index.includes(`](${file})`), file);
});

test("Marketplace issue API excludes the template and reads fixture dependencies and completion", async (t) => {
  const fixture = await createFixture(t);
  const url = await startViewer(t, fixture.root);
  const readIssues = async () => (await (await fetch(url + "/api/issues")).json()).issues;
  assert.deepEqual((await readIssues()).map((issue) => issue.filename), ["README.md"]);
  await addIssues(fixture);
  const [, first, next] = await readIssues();
  assert.equal(first.filename, firstIssue);
  assert.equal(first.status, "completed");
  assert.ok(first.totalChecks > 0);
  assert.equal(first.checkedCount, first.totalChecks);
  assert.equal(next.filename, nextIssue);
  assert.equal(next.status, "open");
  assert.equal(next.checkedCount, 0);
  assert.match(next.content, /Dependencies.*\]\(001-prepare\.md\)/);
  const dependency = await fetch(url + "/api/doc?path=" + firstIssue);
  assert.equal(dependency.status, 200);
  assert.equal((await dependency.json()).content.replaceAll("\r\n", "\n"), first.content);
});

test("Marketplace issue viewer renders the empty backlog, linked dependency and completion", async (t) => {
  const fixture = await createFixture(t);
  const url = await startViewer(t, fixture.root);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  await page.getByText("No issues yet.").waitFor();
  const progress = page.getByRole("progressbar");
  assert.equal(await progress.getAttribute("aria-valuenow"), "0");

  await addIssues(fixture);
  await page.reload();
  await progress.and(page.locator('[aria-valuenow="50"]')).waitFor();
  await page.getByRole("link", { name: "Review", exact: true }).click();
  await page.locator("#viewer").getByRole("heading", { name: "002 — Review" }).waitFor();
  await page.getByRole("link", { name: "001 — Prepare", exact: true }).click();
  await page.locator("#viewer").getByRole("heading", { name: "001 — Prepare" }).waitFor();
  await page.getByRole("button", { name: "Completed", exact: true }).click();
  const rows = page.locator("#issue-list").getByRole("button");
  assert.equal(await rows.count(), 1);
  assert.match(await rows.first().innerText(), /Prepare/);
});
